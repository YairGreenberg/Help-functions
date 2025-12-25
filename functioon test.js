const fs = require('fs').promises;

async function getData(fileName) {
    const data = await fs.readFile(fileName, 'utf8');
    return JSON.parse(data);
}

async function saveData(fileName, data) {
    await fs.writeFile(fileName, JSON.stringify(data, null, 2));
}


const authMiddleware = async (req, res, next) => {
    const username = req.headers['user-auth']; // שליפת שם המשתמש מההדר
    if (!username) return res.status(401).send("No user-auth header");

    const users = await getData('users.json');
    const user = users.find(u => u.username === username);

    if (!user) return res.status(401).send("Unauthorized: User not found");

    req.user = user; // שומרים את פרטי המשתמש על האובייקט req לשימוש בהמשך
    next(); // מאשרים להמשיך ל-Route הבא
};



app.delete('/notes/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    let notes = await getData('notes.json');

    const note = notes.find(n => n.id === id);
    if (!note) return res.status(404).send("Note not found");

    // שוב, בדיקת בעלות לפני מחיקה
    if (note.owner !== req.user.username) {
        return res.status(403).send("Forbidden");
    }

    notes = notes.filter(n => n.id !== id); // משאירים רק את מה שלא מחקנו
    await saveData('notes.json', notes);
    res.send("Note deleted");
});



app.put('/notes/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;
    let notes = await getData('notes.json');

    const note = notes.find(n => n.id === id);
    if (!note) return res.status(404).send("Note not found");

    // בדיקת בעלות: האם המשתמש הנוכחי הוא הבעלים?
    if (note.owner !== req.user.username) {
        return res.status(403).send("Forbidden: You don't own this note");
    }

    note.content = content; // עדכון התוכן
    await saveData('notes.json', notes);
    res.send("Note updated");
});


//רישום משתמש
app.post('/register', async (req, res) => {
    const { username } = req.body;
    const users = await getData('users.json');

    // הבדיקה שהצעת עם find
    const existingUser = users.find(u => u.username === username);
    
    if (existingUser) {
        return res.status(400).send("User already exists");
    }

    const newUser = { id: "u" + Date.now(), username };
    users.push(newUser);
    await saveData('users.json', users);
    
    res.status(201).send("User registered successfully");
});





//ניהול הערות
app.post('/notes', authMiddleware, async (req, res) => {
    const { content } = req.body;
    const notes = await getData('notes.json');

    const newNote = {
        id: "n" + Date.now(),
        owner: req.user.username, // מגיע מה-Middleware
        content
    };

    notes.push(newNote);
    await saveData('notes.json', notes);
    res.status(201).json(newNote);
});