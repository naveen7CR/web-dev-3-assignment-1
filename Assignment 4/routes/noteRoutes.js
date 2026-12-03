const express = require('express');
const Note = require('../models/Note');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Sab routes protected hain
router.use(protect);

// CREATE
router.post('/', async (req, res) => {
    try {
        const { title, content } = req.body;
        if (!title || !content) {
            return res.status(400).json({ message: 'Title and content are required' });
        }
        const note = await Note.create({ user: req.user.id, title, content });
        res.status(201).json(note);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

// READ ALL (sirf apne notes)
router.get('/', async (req, res) => {
    const notes = await Note.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(notes);
});

// READ ONE
router.get('/:id', async (req, res) => {
    const note = await Note.findOne({ _id: req.params.id, user: req.user.id });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json(note);
});

// UPDATE
router.put('/:id', async (req, res) => {
    const note = await Note.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        req.body,
        { new: true, runValidators: true }
    );
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json(note);
});

// DELETE
router.delete('/:id', async (req, res) => {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json({ message: 'Note deleted' });
});

module.exports = router;