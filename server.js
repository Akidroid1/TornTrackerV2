const express = require('express');
const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ===============================
// CONFIG
// ===============================

const API_KEY = 'xddYUGy3OPFNpuRm';

const TRACKED_PLAYERS = [
    3411335,
    4240174,4220199,
3948704,
4038569,
3967213,
3965236
];

const DATA_FILE = path.join(__dirname, 'tracker-data.json');

// ===============================
// INIT
// ===============================

if (!fs.existsSync(DATA_FILE)) {
    fs.writeJsonSync(DATA_FILE, {});
}

app.use(express.static('public'));

// ===============================
// TRACK FUNCTION
// ===============================

async function checkPlayer(playerId) {

    try {

        const url = `https://api.torn.com/user/${playerId}?selections=profile&key=${API_KEY}`;

        const response = await axios.get(url);

        const data = response.data;

        if (data.error) {
            console.log(`Error for ${playerId}:`, data.error.error);
            return;
        }

        const db = await fs.readJson(DATA_FILE);

        if (!db[playerId]) {
            db[playerId] = [];
        }

        db[playerId].push({
            timestamp: Date.now(),
            status: data.last_action.status,
            last_action: data.last_action.relative
        });

        // Keep only 3 days
        const cutoff = Date.now() - (3 * 24 * 60 * 60 * 1000);

        db[playerId] = db[playerId].filter(x => x.timestamp > cutoff);

        await fs.writeJson(DATA_FILE, db, { spaces: 2 });

        console.log(`Tracked ${playerId} - ${data.last_action.status}`);

    } catch (err) {
        console.log(err.message);
    }
}

// ===============================
// LOOP
// ===============================

async function trackerLoop() {

    for (const playerId of TRACKED_PLAYERS) {
        await checkPlayer(playerId);
    }
}

trackerLoop();

setInterval(trackerLoop, 60000);

// ===============================
// API
// ===============================

app.get('/api/data', async (req, res) => {

    const db = await fs.readJson(DATA_FILE);

    res.json(db);
});

// ===============================
// START
// ===============================

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});