/* =====================================================================
   tanda-tangan.js – nama helpdesk di akhir pesan yang tidak memakai salam pembuka

   Cara pasang: di index.html, tambahkan satu baris sebelum </body>
   (taruh tepat di atas <script type="module" src="jadwal.js">):
       <script src="tanda-tangan.js"></script>

   Hasilnya, pesan yang TIDAK diawali salam pembuka otomatis ("Selamat Pagi Kak,
   Saya [Nama] ...") ditutup dengan baris nama di paling bawah:
       ~Nama Helpdesk
   Yang terkena:
     - Template Chat: template bertanda greet:false (Tanya trouble, Konfirmasi, Penutup)
     - Broadcast Gangguan: semua template
     - Rekening: semua template
   Template Chat yang sudah punya salam pembuka tidak diubah (namanya sudah ada di salam).
   Komplain Upstream tidak ikut karena sudah punya penutup sendiri ("[Nama Agen] - Tim Helpdesk Upaznet").

   Nama diambil dari kolom "Nama helpdesk" yang sama di semua tab (diisi sekali, tersimpan
   di browser). Tab Broadcast Gangguan dan Rekening punya kolom nama sendiri di bagian atas
   yang selalu sinkron dengan kolom di Template Chat.
   Kalau nama belum diisi, pesan belum bisa disalin (sesuai SOP: nama wajib dicantumkan).

   Mengatur tab mana yang ikut: ubah daftar SIGN_TABS di bawah (isi dengan id tab).
   ===================================================================== */
(function () {
  "use strict";

  const SIGN_TABS = ["chat", "broadcast", "rekening"];   // id tab yang ikut diberi "~Nama"
  const GAP = "\n\n";                                    // jarak sebelum baris nama ("\n" = tanpa baris kosong)
  const NEED_NAME = "Isi nama helpdesk dulu";
  const IDLE = "Klik teks untuk menyalin";

  const tabOf = (id) => TABS.find((x) => x.id === id);
  const signature = () => "> Helpdesk " + (desk.name.trim() || "[Nama Helpdesk]");

  /* ---------- Template Chat: pesan tanpa salam pembuka diberi nama di akhir ---------- */
  const originalFullText = window.fullText;
  window.fullText = function (t) {
    const text = originalFullText(t);
    return t && t.greet === false && SIGN_TABS.includes("chat") ? text + GAP + signature() : text;
  };

  /* ---------- Tab pesan resmi (broadcast, rekening, dst.): nama di akhir semua pesan ---------- */
  const originalRenderTab = window.renderTab;
  window.renderTab = function (tab) {
    if (!tab || tab.kind === "agents" || !SIGN_TABS.includes(tab.id) || !Array.isArray(tab.items)) return originalRenderTab(tab);
    return originalRenderTab(Object.assign({}, tab, {
      items: tab.items.map((t) => Object.assign({}, t, { text: t.text + GAP + signature() }))
    }));
  };

  /* ---------- Gaya ---------- */
  const style = document.createElement("style");
  style.textContent = ".desk-bar.single{grid-template-columns:minmax(0,1fr);max-width:560px}";
  document.head.appendChild(style);

  /* ---------- Sinkron kolom nama ---------- */
  const chatInput = () => document.getElementById("desk-name");
  const allInputs = () => [chatInput(), ...document.querySelectorAll(".sign-name")].filter(Boolean);

  function afterNameChange(source) {
    allInputs().forEach((i) => {
      if (i !== source && i.value !== desk.name) i.value = desk.name;
      i.classList.remove("invalid");
    });
    SIGN_TABS.forEach((id) => { const t = tabOf(id); if (t) renderTab(t); });
  }

  const ci = chatInput();
  if (ci) ci.addEventListener("input", () => afterNameChange(ci));   // desk.name sudah diperbarui oleh kode bawaan

  /* ---------- Tahan penyalinan kalau nama kosong ---------- */
  function addGuard(grid, nameInput) {
    const guard = (e) => {
      const bubble = e.target.closest && e.target.closest(".bubble.clickable");
      if (!bubble || desk.name.trim()) return;
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      e.stopPropagation();
      e.preventDefault();
      const state = bubble.parentElement.querySelector(".copy-state");
      if (state) {
        state.textContent = NEED_NAME;
        state.classList.add("err");
        setTimeout(() => {
          if (state.textContent === NEED_NAME) { state.textContent = IDLE; state.classList.remove("err"); }
        }, 2200);
      }
      if (nameInput) { nameInput.classList.add("invalid"); nameInput.focus(); }
    };
    grid.addEventListener("click", guard, true);       // fase capture: jalan sebelum penyalinan bawaan
    grid.addEventListener("keydown", guard, true);
  }

  SIGN_TABS.forEach((id) => {
    const tab = tabOf(id);
    const panel = document.getElementById("panel-" + id);
    const grid = document.getElementById("grid-" + id);
    if (!tab || !panel || !grid) return;
    const hint = panel.querySelector(".hint");

    if (tab.kind === "agents") {
      // Template Chat sudah punya kolom nama sendiri
      addGuard(grid, chatInput());
      if (hint) hint.textContent += " Pesan tanpa salam pembuka otomatis ditutup dengan nama helpdesk (~Nama) di baris paling bawah.";
      return;
    }

    // kolom nama di atas tab
    const bar = el("div", "desk-bar single");
    const field = el("div", "field");
    const label = el("label", null, "Nama helpdesk (ditulis di akhir pesan)");
    const input = el("input", "sign-name");
    input.id = "sign-name-" + id;
    label.htmlFor = input.id;
    input.type = "text"; input.placeholder = "Ketik nama"; input.autocomplete = "off";
    input.maxLength = 40; input.value = desk.name;
    input.addEventListener("input", () => {
      desk.name = input.value;
      saveName();
      if (typeof renderDesk === "function" && document.getElementById("grid-chat")) renderDesk();
      afterNameChange(input);
    });
    field.append(label, input);
    bar.appendChild(field);
    const desc = panel.querySelector(".tab-desc");
    if (desc) desc.after(bar); else panel.prepend(bar);

    addGuard(grid, input);
    if (hint) hint.textContent += " Nama helpdesk dari kolom di atas otomatis ditulis di akhir pesan (~Nama).";
  });

  // tampilkan ulang tab yang sudah terlanjur dibuat tanpa nama
  SIGN_TABS.forEach((id) => { const t = tabOf(id); if (t) renderTab(t); });
})();