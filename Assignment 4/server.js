require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const EventEmitter = require('events');

// Routes
const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

// 🔹 Middleware
app.use(express.json());
app.use(express.static('public'));

// 🔹 EventEmitter (Lab requirement)
const appEvents = new EventEmitter();

// Simple event listeners
appEvents.on('user:signup', (data) => {
    console.log(`📢 [EVENT] New user signed up: ${data.email}`);
});
appEvents.on('note:created', (data) => {
    console.log(`📢 [EVENT] Note created by user ${data.userId}: "${data.title}"`);
});
appEvents.on('chat:message', (data) => {
    console.log(`📢 [EVENT] Chat message from ${data.username}: ${data.message}`);
});

// EventEmitter ko app ke andar accessible banado
app.set('events', appEvents);

// 🔹 Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

// Health check
app.get('/', (req, res) => {
    res.json({ message: '🚀 Lab 4 Secure Connect API is running!' });
});

// 🔹 Socket.IO — Real-time chat
// JWT authentication via socket handshake
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error: No token'));

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next();
    } catch (err) {
        next(new Error('Authentication error: Invalid token'));
    }
});

io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (user: ${socket.user.id})`);

    // User ko join event
    socket.on('chat:join', (data) => {
        socket.username = data.username || 'Anonymous';
        io.emit('chat:system', `👋 ${socket.username} joined the chat`);
    });

    // Message receive karo aur sabko broadcast karo
    socket.on('chat:message', (data) => {
        const payload = {
            username: socket.username || 'Anonymous',
            message: data.message,
            time: new Date().toLocaleTimeString()
        };
        appEvents.emit('chat:message', payload); // EventEmitter trigger
        io.emit('chat:message', payload);        // Sab clients ko bhejo
    });

    // Disconnect
    socket.on('disconnect', () => {
        console.log(`🔌 Socket disconnected: ${socket.id}`);
        if (socket.username) {
            io.emit('chat:system', `👤 ${socket.username} left the chat`);
        }
    });
});

// 🔹 DB connect + Server start
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('✅ MongoDB connected');
        server.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB connection failed:', err.message);
        console.log('⚠️  Trying to start server without DB...');
        server.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT} (no DB)`);
        });
    });