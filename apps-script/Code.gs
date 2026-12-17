const SHEET_NAME = 'Akun_Siswa';
const HEADERS = [
  'username',
  'displayName',
  'avatarEmoji',
  'salt',
  'pinHash',
  'sessionToken',
  'stars',
  'coins',
  'xp',
  'level',
  'streakDays',
  'masteredCount',
  'storiesCount',
  'quizzesCount',
  'updatedAt',
  'progressJson',
];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function sha256Hex(text) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    text,
    Utilities.Charset.UTF_8
  );
  return digest
    .map(function (byte) {
      const v = byte < 0 ? byte + 256 : byte;
      return ('0' + v.toString(16)).slice(-2);
    })
    .join('');
}

function getOrCreateAccountsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet
      .getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#4F46E5')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function computeLevelFromXp(xp) {
  const thresholds = [0, 100, 250, 500, 900];
  let level = 1;
  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) level = i + 1;
  }
  return level;
}

function buildLeaderboard(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const list = rows
    .filter(function (row) {
      return String(row[0] || '').trim() !== '';
    })
    .map(function (row) {
      return {
        username: String(row[0]),
        displayName: String(row[1] || row[0]),
        avatarEmoji: String(row[2] || '🦉'),
        stars: Number(row[6] || 0),
        coins: Number(row[7] || 0),
        xp: Number(row[8] || 0),
        level: Number(row[9] || 1),
        streakDays: Number(row[10] || 0),
        masteredCount: Number(row[11] || 0),
        storiesCount: Number(row[12] || 0),
        quizzesCount: Number(row[13] || 0),
        updatedAt: String(row[14] || ''),
      };
    });

  list.sort(function (a, b) {
    if (b.xp !== a.xp) return b.xp - a.xp;
    return b.stars - a.stars;
  });
  return list;
}

function findUserRowIndex(sheet, username) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const colValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const target = String(username).toLowerCase().trim();
  for (let i = 0; i < colValues.length; i++) {
    if (String(colValues[i][0]).toLowerCase().trim() === target) {
      return i + 2; // 1-based sheet row
    }
  }
  return -1;
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'ping';
    const sheet = getOrCreateAccountsSheet();

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        app: 'Bintang English Google Sheets DB',
        totalAccounts: Math.max(0, sheet.getLastRow() - 1),
      });
    }

    if (action === 'leaderboard') {
      return jsonResponse({
        ok: true,
        leaderboard: buildLeaderboard(sheet),
      });
    }

    return jsonResponse({ ok: false, error: 'Aksi GET tidak dikenal.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action;
    const sheet = getOrCreateAccountsSheet();

    if (action === 'register') {
      const username = String(body.username || '')
        .toLowerCase()
        .trim();
      const displayName = String(body.displayName || '').trim().slice(0, 24);
      const avatarEmoji = String(body.avatarEmoji || '🦉').trim() || '🦉';
      const pin = String(body.pin || '').trim();

      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        return jsonResponse({
          ok: false,
          error:
            'Username harus 3–20 karakter huruf kecil, angka, atau garis bawah (_).',
        });
      }
      if (!displayName) {
        return jsonResponse({
          ok: false,
          error: 'Nama panggilan anak wajib diisi.',
        });
      }
      if (!/^\d{4,6}$/.test(pin)) {
        return jsonResponse({
          ok: false,
          error: 'PIN harus terdiri dari 4 sampai 6 angka.',
        });
      }
      if (findUserRowIndex(sheet, username) !== -1) {
        return jsonResponse({
          ok: false,
          error: 'Username sudah dipakai. Coba pilih username lain ya!',
        });
      }

      const salt = Utilities.getUuid();
      const pinHash = sha256Hex(salt + ':' + pin);
      const sessionToken = Utilities.getUuid();
      const nowIso = new Date().toISOString();

      const initialProgress = body.initialProgress || {};
      initialProgress.childName = displayName;

      const row = [
        username,
        displayName,
        avatarEmoji,
        salt,
        pinHash,
        sessionToken,
        Number(initialProgress.stars || 0),
        Number(initialProgress.coins || 20),
        Number(initialProgress.xp || 0),
        1,
        Number(initialProgress.streakDays || 0),
        0,
        0,
        0,
        nowIso,
        JSON.stringify(initialProgress),
      ];
      sheet.appendRow(row);

      return jsonResponse({
        ok: true,
        user: {
          username: username,
          displayName: displayName,
          avatarEmoji: avatarEmoji,
          sessionToken: sessionToken,
        },
        progress: initialProgress,
        leaderboard: buildLeaderboard(sheet),
      });
    }

    if (action === 'login') {
      const username = String(body.username || '')
        .toLowerCase()
        .trim();
      const pin = String(body.pin || '').trim();
      const rowIdx = findUserRowIndex(sheet, username);
      if (rowIdx === -1) {
        return jsonResponse({
          ok: false,
          error: 'Username tidak ditemukan. Periksa kembali atau daftar akun baru.',
        });
      }

      const row = sheet.getRange(rowIdx, 1, 1, HEADERS.length).getValues()[0];
      const salt = String(row[3] || '');
      const storedHash = String(row[4] || '');
      if (sha256Hex(salt + ':' + pin) !== storedHash) {
        return jsonResponse({
          ok: false,
          error: 'PIN salah! Coba ingat kembali PIN 4–6 angka milikmu.',
        });
      }

      const sessionToken = Utilities.getUuid();
      sheet.getRange(rowIdx, 6).setValue(sessionToken);

      let parsedProgress = null;
      try {
        parsedProgress = JSON.parse(String(row[15] || '{}'));
      } catch (parseErr) {
        parsedProgress = {};
      }

      return jsonResponse({
        ok: true,
        user: {
          username: String(row[0]),
          displayName: String(row[1]),
          avatarEmoji: String(row[2] || '🦉'),
          sessionToken: sessionToken,
        },
        progress: parsedProgress,
        leaderboard: buildLeaderboard(sheet),
      });
    }

    if (action === 'restore') {
      const username = String(body.username || '')
        .toLowerCase()
        .trim();
      const sessionToken = String(body.sessionToken || '').trim();
      const rowIdx = findUserRowIndex(sheet, username);
      if (rowIdx === -1) {
        return jsonResponse({ ok: false, error: 'Akun tidak ditemukan.' });
      }
      const row = sheet.getRange(rowIdx, 1, 1, HEADERS.length).getValues()[0];
      if (!sessionToken || String(row[5] || '') !== sessionToken) {
        return jsonResponse({
          ok: false,
          error: 'Sesi login sudah berakhir. Silakan masuk lagi.',
        });
      }
      let parsedProgress = {};
      try {
        parsedProgress = JSON.parse(String(row[15] || '{}'));
      } catch (parseErr) {
        parsedProgress = {};
      }
      return jsonResponse({
        ok: true,
        user: {
          username: String(row[0]),
          displayName: String(row[1]),
          avatarEmoji: String(row[2] || '🦉'),
          sessionToken: sessionToken,
        },
        progress: parsedProgress,
        leaderboard: buildLeaderboard(sheet),
      });
    }

    if (action === 'sync') {
      const username = String(body.username || '')
        .toLowerCase()
        .trim();
      const sessionToken = String(body.sessionToken || '').trim();
      const progress = body.progress;
      const avatarEmoji = body.avatarEmoji;

      if (!progress || typeof progress !== 'object') {
        return jsonResponse({ ok: false, error: 'Data progres tidak valid.' });
      }
      const rowIdx = findUserRowIndex(sheet, username);
      if (rowIdx === -1) {
        return jsonResponse({ ok: false, error: 'Akun tidak ditemukan.' });
      }

      const row = sheet.getRange(rowIdx, 1, 1, HEADERS.length).getValues()[0];
      if (!sessionToken || String(row[5] || '') !== sessionToken) {
        return jsonResponse({
          ok: false,
          error: 'Sesi login tidak valid. Silakan masuk ulang.',
        });
      }

      const xp = Number(progress.xp || 0);
      const stars = Number(progress.stars || 0);
      const coins = Number(progress.coins || 0);
      const streakDays = Number(progress.streakDays || 0);
      const displayName = String(progress.childName || row[1]).trim().slice(0, 24);
      const nextAvatar = String(avatarEmoji || row[2] || '🦉');
      const masteredCount = Array.isArray(progress.masteredWordIds)
        ? progress.masteredWordIds.length
        : 0;
      const storiesCount = Array.isArray(progress.completedStoryIds)
        ? progress.completedStoryIds.length
        : 0;
      const quizzesCount = Number(progress.quizzesCompleted || 0);
      const nowIso = new Date().toISOString();

      sheet
        .getRange(rowIdx, 2, 1, 2)
        .setValues([[displayName, nextAvatar]]);
      sheet
        .getRange(rowIdx, 7, 1, 10)
        .setValues([
          [
            stars,
            coins,
            xp,
            computeLevelFromXp(xp),
            streakDays,
            masteredCount,
            storiesCount,
            quizzesCount,
            nowIso,
            JSON.stringify(progress),
          ],
        ]);

      return jsonResponse({
        ok: true,
        updatedAt: nowIso,
        leaderboard: buildLeaderboard(sheet),
      });
    }

    return jsonResponse({ ok: false, error: 'Aksi POST tidak dikenal.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (e2) {
      // Ignore
    }
  }
}
