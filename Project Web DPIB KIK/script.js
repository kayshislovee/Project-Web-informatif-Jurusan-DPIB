/* ============================================================
   DPIB WEBSITE — script.js
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ── 1. SCROLL REVEAL ── */
  const revealEls = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      const title = entry.target.closest('section')?.querySelector('.section-title');
      if (title) title.classList.add('line-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { root: null, threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(el => revealObserver.observe(el));


  /* ── 2. NAVBAR SHRINK ── */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });


  /* ── 3. HAMBURGER MENU ── */
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');

  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
  });


  /* ── 4. SMOOTH SCROLL ── */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const offset = navbar.offsetHeight + 8;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  // Hero button scroll
  const btnPrimary = document.querySelector('.hero__content .btn-primary');
  if (btnPrimary) btnPrimary.addEventListener('click', () =>
    document.getElementById('tentang')?.scrollIntoView({ behavior: 'smooth' }));


  /* ── 5. SCROLL TO TOP ── */
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  window.addEventListener('scroll', () => {
    scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });


  /* ── 6. HERO PARALLAX ── */
  const hero = document.querySelector('.hero');
  window.addEventListener('scroll', () => {
    if (hero) hero.style.backgroundPositionY = `calc(center + ${window.scrollY * 0.3}px)`;
  }, { passive: true });


  /* ── 7. RIPPLE EFFECT pada tombol ── */
  if (!document.getElementById('ripple-style')) {
    const s = document.createElement('style');
    s.id = 'ripple-style';
    s.textContent = '@keyframes ripple-expand { to { transform: scale(4); opacity: 0; } }';
    document.head.appendChild(s);
  }

  document.querySelectorAll('.btn-primary').forEach(btn => {
    btn.addEventListener('click', function (e) {
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement('span');
      Object.assign(ripple.style, {
        position: 'absolute', borderRadius: '50%',
        background: 'rgba(255,255,255,0.4)', transform: 'scale(0)',
        animation: 'ripple-expand 0.55s linear forwards',
        width: '120px', height: '120px',
        left: `${e.clientX - rect.left - 60}px`,
        top: `${e.clientY - rect.top - 60}px`,
        pointerEvents: 'none',
      });
      this.style.position = 'relative';
      this.style.overflow = 'hidden';
      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  });


  /* ── 8. GALERI 3D TILT ── */
  document.querySelectorAll('.galeri__item').forEach(card => {
    card.addEventListener('mousemove', function (e) {
      const rect = this.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width  - 0.5;
      const y = (e.clientY - rect.top)  / rect.height - 0.5;
      this.style.transition = 'box-shadow 0.35s';
      this.style.transform = `translateY(-8px) scale(1.02) rotateX(${-y * 6}deg) rotateY(${x * 6}deg)`;
    });
    card.addEventListener('mouseleave', function () {
      this.style.transition = 'transform 0.5s cubic-bezier(0.22,1,0.36,1), box-shadow 0.35s';
      this.style.transform = '';
    });
  });


  /* ── 9. PROFESI ITEM GLOW ── */
  document.querySelectorAll('.profesi-item').forEach(item => {
    item.addEventListener('mouseenter', function () {
      this.style.filter = 'drop-shadow(0 0 8px rgba(255,255,255,0.5))';
    });
    item.addEventListener('mouseleave', function () {
      this.style.filter = '';
    });
  });


  /* ── 10. SISTEM KOMENTAR (PHP + MySQL) ── */

  const API_URL = 'api_komentar.php'; // path relatif ke file PHP

  // ── Helpers UI ──

  function formatWaktu(isoStr) {
    const d = new Date(isoStr);
    const opts = { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return d.toLocaleDateString('id-ID', opts);
  }

  function renderStars(rating) {
    return '★'.repeat(Number(rating)) + '☆'.repeat(5 - Number(rating));
  }

  function getInisial(nama) {
    const parts = nama.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return nama.substring(0, 2).toUpperCase();
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(String(str)));
    return div.innerHTML;
  }

  function showAlert(pesan, tipe) {
    const alertEl = document.getElementById('kom-alert');
    if (!alertEl) return;
    alertEl.textContent = pesan;
    alertEl.className = `komentar__alert ${tipe}`;
    alertEl.style.display = 'block';
    setTimeout(() => { alertEl.style.display = 'none'; }, 4000);
  }

  function setLoading(isLoading) {
    const btn = document.getElementById('btnKirimKomentar');
    if (!btn) return;
    btn.disabled = isLoading;
    btn.innerHTML = isLoading
      ? '<span class="btn-icon">⏳</span> Mengirim...'
      : '<span class="btn-icon">💬</span> Kirim Komentar';
  }

  // ── Render kartu komentar ──

  function buatKomCard(kom) {
    const card = document.createElement('div');
    card.className = 'kom-card';
    card.dataset.id = kom.id;

    card.innerHTML = `
      <div class="kom-card__header">
        <div class="kom-card__avatar">${getInisial(kom.nama)}</div>
        <div class="kom-card__meta">
          <div class="kom-card__name">${escapeHtml(kom.nama)}</div>
          <div class="kom-card__info">
            <span class="kom-card__peran">${escapeHtml(kom.peran)}</span>
            <span class="kom-card__topik">#${escapeHtml(kom.topik)}</span>
            <span class="kom-card__time">🕐 ${formatWaktu(kom.waktu)}</span>
          </div>
        </div>
        <div class="kom-card__stars">${renderStars(kom.rating)}</div>
        <button class="kom-card__delete" data-id="${kom.id}" title="Hapus komentar ini" aria-label="Hapus">🗑</button>
      </div>
      <div class="kom-card__body">${escapeHtml(kom.pesan)}</div>
    `;

    card.querySelector('.kom-card__delete').addEventListener('click', function () {
      if (confirm('Hapus komentar ini dari database?')) {
        hapusKomentar(kom.id);
      }
    });

    return card;
  }

  // ── FETCH: Ambil komentar dari database ──

  async function tampilkanKomentar() {
    const filterVal   = document.getElementById('filterTopik')?.value || 'Semua';
    const container   = document.getElementById('komentarList');
    const empty       = document.getElementById('komentarEmpty');
    const countTitle  = document.getElementById('komentar-count-title');

    if (!container) return;

    // Tampilkan loading
    container.querySelectorAll('.kom-card').forEach(c => c.remove());
    if (empty) {
      empty.style.display = 'flex';
      empty.innerHTML = '<span class="empty-icon">⏳</span><p>Memuat komentar...</p>';
    }

    try {
      const params = filterVal !== 'Semua' ? `?topik=${encodeURIComponent(filterVal)}` : '';
      const res    = await fetch(API_URL + params);
      const json   = await res.json();

      if (!json.success) throw new Error(json.message);

      const list  = json.data.komentar;
      const total = json.data.total;

      // Update judul
      if (countTitle) {
        const label = filterVal === 'Semua'
          ? `Semua Komentar (${total})`
          : `Komentar: ${filterVal} (${list.length})`;
        countTitle.textContent = label;
      }

      container.querySelectorAll('.kom-card').forEach(c => c.remove());

      if (list.length === 0) {
        if (empty) {
          empty.style.display = 'flex';
          empty.innerHTML = '<span class="empty-icon">💬</span><p>Belum ada komentar. Jadilah yang pertama!</p>';
        }
      } else {
        if (empty) empty.style.display = 'none';
        list.forEach(kom => container.appendChild(buatKomCard(kom)));
      }

    } catch (err) {
      console.error('Gagal memuat komentar:', err);
      if (empty) {
        empty.style.display = 'flex';
        empty.innerHTML = '<span class="empty-icon">❌</span><p>Gagal memuat komentar. Pastikan server PHP sudah berjalan.</p>';
      }
    }
  }

  // ── FETCH: Kirim komentar baru ke database ──

  async function kirimKomentar(data) {
    const res  = await fetch(API_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(data),
    });
    return res.json();
  }

  // ── FETCH: Hapus komentar dari database ──

  async function hapusKomentar(id) {
    try {
      const res  = await fetch(`${API_URL}?id=${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        tampilkanKomentar();
      } else {
        alert('Gagal menghapus: ' + json.message);
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  // ── Star rating ──

  const starContainer = document.getElementById('starRating');
  const ratingInput   = document.getElementById('kom-rating');

  if (starContainer) {
    const stars = starContainer.querySelectorAll('.star');

    function updateStars(val) {
      stars.forEach(s => s.classList.toggle('active', parseInt(s.dataset.val) <= val));
    }

    stars.forEach(star => {
      star.addEventListener('mouseenter', () => updateStars(parseInt(star.dataset.val)));
      star.addEventListener('mouseleave', () => updateStars(parseInt(ratingInput.value)));
      star.addEventListener('click', () => {
        ratingInput.value = star.dataset.val;
        updateStars(parseInt(star.dataset.val));
      });
    });
  }

  // ── Char counter ──

  const pesanInput = document.getElementById('kom-pesan');
  const charCount  = document.getElementById('charCount');
  if (pesanInput && charCount) {
    pesanInput.addEventListener('input', function () {
      charCount.textContent = this.value.length;
      charCount.style.color = this.value.length > 450 ? '#e74c3c' : '#999';
    });
  }

  // ── Tombol kirim ──

  const btnKirim = document.getElementById('btnKirimKomentar');
  if (btnKirim) {
    btnKirim.addEventListener('click', async function () {
      const nama   = document.getElementById('kom-nama').value.trim();
      const peran  = document.getElementById('kom-peran').value;
      const topik  = document.getElementById('kom-topik').value;
      const rating = parseInt(document.getElementById('kom-rating').value);
      const pesan  = document.getElementById('kom-pesan').value.trim();

      // Validasi sisi klien
      if (!nama)          return showAlert('⚠️ Nama tidak boleh kosong.', 'error');
      if (nama.length < 2) return showAlert('⚠️ Nama terlalu pendek (minimal 2 karakter).', 'error');
      if (rating === 0)   return showAlert('⚠️ Harap berikan rating bintang terlebih dahulu.', 'error');
      if (!pesan)         return showAlert('⚠️ Komentar tidak boleh kosong.', 'error');
      if (pesan.length < 5) return showAlert('⚠️ Komentar terlalu singkat (minimal 5 karakter).', 'error');

      setLoading(true);

      try {
        const json = await kirimKomentar({ nama, peran, topik, rating, pesan });

        if (json.success) {
          // Reset form
          document.getElementById('kom-nama').value  = '';
          document.getElementById('kom-peran').value = 'Pengunjung';
          document.getElementById('kom-topik').value = 'Umum';
          document.getElementById('kom-rating').value = '0';
          document.getElementById('kom-pesan').value = '';
          if (charCount) charCount.textContent = '0';
          if (starContainer) starContainer.querySelectorAll('.star').forEach(s => s.classList.remove('active'));

          showAlert('✅ Komentar berhasil disimpan ke database! Terima kasih.', 'success');

          // Reset filter ke Semua agar komentar baru langsung terlihat
          const filterTopikEl = document.getElementById('filterTopik');
          if (filterTopikEl) filterTopikEl.value = 'Semua';

          await tampilkanKomentar();

          setTimeout(() => {
            document.getElementById('komentarList')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 300);

        } else {
          showAlert('❌ ' + (json.message || 'Gagal menyimpan komentar.'), 'error');
        }

      } catch (err) {
        showAlert('❌ Koneksi ke server gagal. Pastikan PHP server sudah aktif.', 'error');
        console.error(err);
      } finally {
        setLoading(false);
      }
    });
  }

  // ── Filter ──

  const filterTopik = document.getElementById('filterTopik');
  if (filterTopik) {
    filterTopik.addEventListener('change', tampilkanKomentar);
  }

  // ── Auto-refresh setiap 30 detik ──
  tampilkanKomentar();
  setInterval(tampilkanKomentar, 30000);

});