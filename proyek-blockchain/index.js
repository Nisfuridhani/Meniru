const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.json());

const DB_FILE = path.join(__dirname, 'database-saldo.json');
const TOKEN_DB_FILE = path.join(__dirname, 'database-token.json');

class BlockchainEkonomi {
    constructor() {
        this.miningReward = 50;
        this.tokenCreationFee = 100; // BIAYA BUAT TOKEN (100 BLC)
        this.gasFee = 2;            // GAS FEE TRANSAKSI (2 BLC)
        this.balances = {};
        this.tokens = {};
        this.loadDatabase();
    }

    loadDatabase() {
        if (fs.existsSync(DB_FILE)) {
            this.balances = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        } else {
            this.balances = { "DOMPET_UTAMA_ANDA_3000_KOIN": 3000, "17dUpULLuK9a1bYoYVh1m1E4WH8tzjeAfm": 150 };
            this.saveDatabase();
        }

        if (fs.existsSync(TOKEN_DB_FILE)) {
            this.tokens = JSON.parse(fs.readFileSync(TOKEN_DB_FILE, 'utf8'));
        } else {
            this.tokens = {};
            this.saveTokenDatabase();
        }
    }

    saveDatabase() { fs.writeFileSync(DB_FILE, JSON.stringify(this.balances, null, 4), 'utf8'); }
    saveTokenDatabase() { fs.writeFileSync(TOKEN_DB_FILE, JSON.stringify(this.tokens, null, 4), 'utf8'); }
}

const beliCoin = new BlockchainEkonomi();

// TAMPILAN WEB UTAMA DENGAN INFO BIAYA JARINGAN
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>BeliCoin Network - Web Resmi</title>
        <style>
            body { font-family: 'Segoe UI', sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; line-height: 1.6; }
            .container { max-width: 800px; margin: 0 auto; background: #1e293b; padding: 30px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); }
            h1, h2 { color: #38bdf8; text-align: center; }
            .coin-wrapper { perspective: 800px; display: flex; justify-content: center; margin: 20px 0; }
            .coin { width: 100px; height: 100px; background: linear-gradient(135deg, #fcd34d, #d97706); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 3.5em; font-weight: bold; color: #78350f; animation: putarKoin3D 4s linear infinite; transform-style: preserve-3d; box-shadow: 0 0 20px rgba(245, 158, 11, 0.4); border: 3px double #fef08a; }
            @keyframes putarKoin3D { 0% { transform: rotateY(0deg); } 100% { transform: rotateY(360deg); } }
            .form-box { background: #0f172a; padding: 20px; border-radius: 8px; border: 1px solid #334155; margin-top: 20px; }
            .fee-info { background: #7c2d12; color: #fecdd3; padding: 10px; border-radius: 6px; text-align: center; font-weight: bold; margin-bottom: 15px; border: 1px solid #b91c1c; }
            input, button { width: 100%; padding: 10px; margin: 8px 0; border-radius: 6px; border: 1px solid #334155; box-sizing: border-box; }
            input { background: #1e293b; color: white; }
            button { background: #0ea5e9; color: white; font-weight: bold; cursor: pointer; border: none; }
            button:hover { background: #0284c7; }
            .btn-link { display: inline-block; background: #334155; color: #38bdf8; padding: 8px 15px; border-radius: 6px; text-decoration: none; margin: 5px; font-weight: bold; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="coin-wrapper"><div class="coin">B</div></div>
            <h1>🚀 BeliCoin Network</h1>
            <p style="text-align:center;">Platform Pembuatan Blockchain & Token Publik Terdesentralisasi</p>
            
            <div style="text-align:center; margin-bottom: 20px;">
                <a href="/saldo" class="btn-link" target="_blank">📈 Koin Utama (BLC)</a>
                <a href="/daftar-token" class="btn-link" target="_blank">🪙 Token Buatan Publik</a>
            </div>

            <div class="form-box">
                <h2>🛠️ Buat Token Baru Anda</h2>
                <div class="fee-info">⚠️ Biaya Pembuatan: 100 BLC (Koin Utama) + Gas Fee: 2 BLC</div>
                <form action="/buat-token-form" method="POST">
                    <input type="text" name="nama" placeholder="Nama Token (Contoh: Garuda Coin)" required>
                    <input type="text" name="simbol" placeholder="Simbol (Contoh: GRD)" required>
                    <input type="number" name="supply" placeholder="Total Supply Awal Token Anda" required>
                    <input type="text" name="owner" placeholder="Alamat Dompet Anda (Harus punya saldo BeliCoin)" required>
                    <button type="submit">🚀 Potong Saldo BLC & Terbitkan Token</button>
                </form>
            </div>
        </div>
    </body>
    </html>
    `);
});

app.use(express.urlencoded({ extended: true }));

// PROSES SMART CONTRACT PEMBUATAN TOKEN DENGAN CEK BIAYA & GAS FEE
app.post('/buat-token-form', (req, res) => {
    const { nama, simbol, supply, owner } = req.body;
    const simbolUpper = simbol.toUpperCase();
    const totalBiayaBLC = beliCoin.tokenCreationFee + beliCoin.gasFee; // 102 BLC

    // 1. Cek apakah alamat dompet pembuat terdaftar di database koin utama
    if (beliCoin.balances[owner] === undefined) {
        return res.send(`<h3>Error: Alamat dompet tidak dikenali di jaringan BeliCoin! Anda harus memiliki dompet terlebih dahulu.</h3><a href="/">Kembali</a>`);
    }

    // 2. CEK VALIDASI SALDO: Apakah saldo BeliCoin utama mereka cukup untuk membayar biaya?
    if (beliCoin.balances[owner] < totalBiayaBLC) {
        return res.send(`
            <div style="font-family:sans-serif; background:#0f172a; color:white; padding:30px; max-width:600px; margin:50px auto; border:1px solid #ef4444; border-radius:10px;">
                <h2 style="color:#ef4444;">❌ TRANSAKSI GAGAL: Saldo Tidak Cukup!</h2>
                <p>Biaya pembuatan token adalah <strong>100 BLC</strong> + Gas Fee <strong>2 BLC</strong> (Total: 102 BLC).</p>
                <p>Saldo dompet Anda saat ini hanya: <strong>${beliCoin.balances[owner]} BLC</strong>.</p>
                <p style="color:#94a3b8;">Silakan lakukan penambangan (mining) terlebih dahulu untuk mengumpulkan koin utama!</p>
                <a href="/" style="background:#ef4444; color:white; padding:10px 20px; display:inline-block; border-radius:50px; text-decoration:none; font-weight:bold; margin-top:10px;">Kembali</a>
            </div>
        `);
    }

    if (beliCoin.tokens[simbolUpper]) {
        return res.send(`<h3>Error: Simbol Token ${simbolUpper} sudah terpakai!</h3><a href="/">Kembali</a>`);
    }

    // 3. PROSES SMART CONTRACT: Potong saldo BLC utama milik pengguna
    beliCoin.balances[owner] -= totalBiayaBLC;
    // Pindahkan biaya pembuatan 100 BLC ke dompet utama Anda sebagai developer
    beliCoin.balances["DOMPET_UTAMA_ANDA_3000_KOIN"] += beliCoin.tokenCreationFee;
    // Pindahkan 2 BLC gas fee ke kas jaringan (atau penambang)
    beliCoin.balances["DOMPET_UTAMA_ANDA_3000_KOIN"] += beliCoin.gasFee;

    // 4. Terbitkan token kustom baru mereka
    beliCoin.tokens[simbolUpper] = {
        namaToken: nama,
        simbolToken: simbolUpper,
        totalSupply: parseInt(supply),
        pembuat: owner,
        waktuDibuat: new Date().toLocaleString(),
        balances: { [owner]: parseInt(supply) }
    };

    beliCoin.saveDatabase();
    beliCoin.saveTokenDatabase();

    res.send(`
        <div style="font-family:sans-serif; background:#0f172a; color:white; padding:30px; border-radius:10px; max-width:600px; margin:50px auto; border:1px solid #38bdf8;">
            <h2 style="color:#34d399;">🎉 SMART CONTRACT SUKSES: Token Diterbitkan</h2>
            <p><strong>Nama Token Baru:</strong> ${nama} (${simbolUpper})</p>
            <p><strong>Total Supply:</strong> ${parseInt(supply).toLocaleString()} ${simbolUpper}</p>
            <hr style="border-color:#334155;">
            <p style="color:#f43f5e;"><strong>Sistem Pembayaran Jaringan:</strong></p>
            <p>Saldo BeliCoin (BLC) Anda telah dipotong sebesar 102 BLC untuk biaya pembuatan & gas fee.</p>
            <p>Sisa Saldo BLC Utama Anda sekarang: <strong>${beliCoin.balances[owner]} BLC</strong>.</p>
            <a href="/" style="background:#0ea5e9; color:white; padding:10px 20px; display:inline-block; border-radius:50px; text-decoration:none; font-weight:bold; margin-top:10px;">Kembali ke Beranda</a>
        </div>
    `);
});

app.get('/daftar-token', (req, res) => { res.json(beliCoin.tokens); });
app.get('/saldo', (req, res) => { res.json(beliCoin.balances); });

app.listen(PORT, () => {
    console.log(`=== ECO-SYSTEM BLOCKCHAIN LIVE DI PORT ${PORT} ===`);
});
