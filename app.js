import "dotenv/config";
import express from "express";
import basicAuth from "express-basic-auth";
import { createClient } from "@supabase/supabase-js";

const app = express();
const PORT = process.env.PORT || 3001;

const requiredEnv = [
    "SUPABASE_URL",
    "SUPABASE_SECRET_KEY",
    "APP_USERNAME",
    "APP_PASSWORD"
];

for (const name of requiredEnv) {
    if (!process.env[name]) {
        throw new Error(`Konfigurasi ${name} belum diisi.`);
    }
}

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    }
);

app.use(express.json());
app.use(express.static("public"));

app.use("/api", basicAuth({
    users: {
        [process.env.APP_USERNAME]: process.env.APP_PASSWORD
    },
    challenge: true
}));

app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (
        ["POST", "PUT", "DELETE"].includes(req.method) &&
        req.get("X-Inventaris-Request") !== "1"
    ) {
        return res.status(403).json({
            pesan: "Permintaan tidak valid"
        });
    }

    next();
});

app.get("/", (req, res) => {
    res.redirect("/index.html");
});

app.get("/api/login", (req, res) => {
    res.redirect("/");
});

// Validasi data barang
function validasiBarang(body) {
    const nama = body?.nama_barang;
    const stok = body?.stok;

    return (
        typeof nama === "string" &&
        nama.trim().length > 0 &&
        nama.trim().length <= 100 &&
        Number.isInteger(stok) &&
        stok >= 0 &&
        stok <= 4294967295
    );
}

// READ - Menampilkan barang
app.get("/api/barang", async (req, res) => {
    const { data, error } = await supabase
        .from("barang")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        return res.status(500).json({
            pesan: "Gagal mengambil data"
        });
    }

    res.json(data);
});

// CREATE - Menambahkan barang
app.post("/api/barang", async (req, res) => {
    if (!validasiBarang(req.body)) {
        return res.status(400).json({
            pesan: "Data tidak valid"
        });
    }

    const { nama_barang, stok } = req.body;

    const { error } = await supabase
        .from("barang")
        .insert({
            nama_barang: nama_barang.trim(),
            stok
        });

    if (error) {
        return res.status(500).json({
            pesan: "Gagal menambahkan barang"
        });
    }

    res.status(201).json({
        pesan: "Barang berhasil ditambahkan"
    });
});

// UPDATE - Mengubah barang
app.put("/api/barang/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (!validasiBarang(req.body) ||
        !Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            pesan: "Data tidak valid"
        });
    }

    const { nama_barang, stok } = req.body;

    const { data, error } = await supabase
        .from("barang")
        .update({
            nama_barang: nama_barang.trim(),
            stok
        })
        .eq("id", id)
        .select("id")
        .maybeSingle();

    if (error) {
        return res.status(500).json({
            pesan: "Gagal mengubah barang"
        });
    }

    if (!data) {
        return res.status(404).json({
            pesan: "Barang tidak ditemukan"
        });
    }

    res.json({
        pesan: "Barang berhasil diubah"
    });
});

// DELETE - Menghapus barang
app.delete("/api/barang/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            pesan: "ID tidak valid"
        });
    }

    const { data, error } = await supabase
        .from("barang")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

    if (error) {
        return res.status(500).json({
            pesan: "Gagal menghapus barang"
        });
    }

    if (!data) {
        return res.status(404).json({
            pesan: "Barang tidak ditemukan"
        });
    }

    res.json({
        pesan: "Barang berhasil dihapus"
    });
});

// Pengujian koneksi
app.get("/api/health", async (req, res) => {
    const { count, error } = await supabase
        .from("barang")
        .select("id", { count: "exact", head: true });

    if (error) {
        return res.status(500).json({
            pesan: "Koneksi Supabase gagal"
        });
    }

    res.json({
        pesan: "Koneksi Supabase berhasil",
        jumlah_data: count
    });
});

app.listen(PORT, () => {
    console.log(`Server berjalan di port ${PORT}`);
});