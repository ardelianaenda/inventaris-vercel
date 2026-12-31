const form = document.getElementById("formBarang");
const nama = document.getElementById("nama_barang");
const stok = document.getElementById("stok");
const tabel = document.getElementById("dataBarang");
const pesan = document.getElementById("pesan");
const judul = document.getElementById("judulForm");
const btnSimpan = document.getElementById("btnSimpan");
const btnBatal = document.getElementById("btnBatal");

let idEdit = null;

async function request(url, method = "GET", body = null) {
    const response = await fetch(url, {
        method,
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            "X-Inventaris-Request": "1"
        },
        ...(body ? { body: JSON.stringify(body) } : {})
    });

    if (response.status === 401) {
        window.location.href = "/api/login";
        throw new Error("Silakan login.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.pesan || "Terjadi kesalahan.");
    }

    return data;
}

function tampilkanPesan(teks, error = false) {
    pesan.textContent = teks;
    pesan.hidden = false;
    pesan.classList.toggle("error", error);
}

// READ
async function tampilkanBarang() {
    const data = await request("/api/barang");

    tabel.replaceChildren();

    if (data.length === 0) {
        const row = tabel.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 4;
        cell.textContent = "Belum ada data barang";
        return;
    }

    data.forEach((barang, index) => {
        const row = tabel.insertRow();

        row.insertCell().textContent = index + 1;
        row.insertCell().textContent = barang.nama_barang;
        row.insertCell().textContent = barang.stok;

        const aksi = row.insertCell();

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.className = "btn-edit";
        edit.addEventListener("click", () => editBarang(barang));

        const hapus = document.createElement("button");
        hapus.textContent = "Hapus";
        hapus.className = "btn-hapus";
        hapus.addEventListener("click", () => hapusBarang(barang.id));

        aksi.append(edit, hapus);
    });
}

// CREATE dan UPDATE
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const data = {
        nama_barang: nama.value.trim(),
        stok: Number(stok.value)
    };

    btnSimpan.disabled = true;

    try {
        const hasil = idEdit === null
            ? await request("/api/barang", "POST", data)
            : await request(`/api/barang/${idEdit}`, "PUT", data);

        resetForm();
        await tampilkanBarang();
        tampilkanPesan(hasil.pesan);
    } catch (error) {
        tampilkanPesan(error.message, true);
    } finally {
        btnSimpan.disabled = false;
    }
});

function editBarang(barang) {
    idEdit = barang.id;
    nama.value = barang.nama_barang;
    stok.value = barang.stok;

    judul.textContent = "Edit Barang";
    btnSimpan.textContent = "Simpan Perubahan";
    btnBatal.hidden = false;

    nama.focus();
}

function resetForm() {
    form.reset();
    idEdit = null;

    judul.textContent = "Tambah Barang";
    btnSimpan.textContent = "Tambah Barang";
    btnBatal.hidden = true;
}

btnBatal.addEventListener("click", resetForm);

// DELETE
async function hapusBarang(id) {
    if (!confirm("Yakin ingin menghapus barang ini?")) {
        return;
    }

    try {
        const hasil = await request(`/api/barang/${id}`, "DELETE");

        if (idEdit === id) {
            resetForm();
        }

        await tampilkanBarang();
        tampilkanPesan(hasil.pesan);
    } catch (error) {
        tampilkanPesan(error.message, true);
    }
}

tampilkanBarang().catch(error => {
    tabel.replaceChildren();
    const cell = tabel.insertRow().insertCell();
    cell.colSpan = 4;
    cell.textContent = "Gagal memuat data";
    tampilkanPesan(error.message, true);
});