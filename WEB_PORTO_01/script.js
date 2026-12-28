(function () {
    'use strict';

    // =====================================================
    // PENGATURAN
    // =====================================================

    // Seberapa bagian section harus terlihat (0 - 1) agar animasi mulai
    const BATAS_TERLIHAT = 0.35;


    // =====================================================
    // 1. TANDAI JAVASCRIPT AKTIF
    //    CSS bisa memakai class ".js" untuk menyiapkan
    //    kondisi awal animasi.
    // =====================================================

    document.documentElement.classList.add('js');


    // =====================================================
    // 2. NAVIGATION MENU (indikator yang bergerak)
    // =====================================================

    function initNavigation(root) {
        const menu      = root.querySelector('.sn-menu');
        const links     = [...root.querySelectorAll('.sn-link')];
        const indicator = root.querySelector('.sn-indicator');

        // Berhenti jika elemen yang dibutuhkan tidak lengkap
        if (!menu || !links.length || !indicator) return;

        // Apakah indikator ikut bergerak saat kursor melewati link?
        // (matikan dengan atribut data-sn-follow="false")
        const indikatorMengikutiKursor =
            root.getAttribute('data-sn-follow') !== 'false';


        // ---------- Fungsi bantu ----------

        // Link yang sedang aktif (default: link pertama)
        function getActive() {
            return root.querySelector('.sn-link[aria-current="page"]') || links[0];
        }

        // Pindahkan indikator ke posisi link tertentu
        function moveTo(link) {
            root.style.setProperty('--sn-x', `${link.offsetLeft}px`);
            root.style.setProperty('--sn-w', `${link.offsetWidth}px`);

            // Tandai "sedang preview" jika indikator ada di link non-aktif
            root.classList.toggle('sn-previewing', link !== getActive());
        }

        // Kembalikan indikator ke link aktif
        function resetIndicator() {
            moveTo(getActive());
        }

        // Geser menu agar link terlihat (untuk menu yang bisa di-scroll)
        function scrollKeLink(link) {
            const menuBisaDiscroll = menu.scrollWidth > menu.clientWidth;
            if (!menuBisaDiscroll) return;

            const kurangiGerakan = window.matchMedia(
                '(prefers-reduced-motion: reduce)'
            ).matches;

            link.scrollIntoView({
                block: 'nearest',
                inline: 'center',
                behavior: kurangiGerakan ? 'auto' : 'smooth'
            });
        }

        // Jadikan link tertentu sebagai link aktif
        function setActive(link) {
            links.forEach((item) => {
                if (item === link) {
                    item.setAttribute('aria-current', 'page');
                } else {
                    item.removeAttribute('aria-current');
                }
            });

            moveTo(link);
            scrollKeLink(link);

            // Kirim event agar bagian lain bisa tahu menu berubah
            root.dispatchEvent(
                new CustomEvent('sn:change', {
                    bubbles: true,
                    detail: {
                        link: link,
                        href: link.getAttribute('href')
                    }
                })
            );
        }


        // ---------- Event ----------

        // Event pada setiap link
        links.forEach((link) => {
            link.addEventListener('click', () => setActive(link));

            link.addEventListener('mouseenter', () => {
                if (indikatorMengikutiKursor) moveTo(link);
            });

            link.addEventListener('focus', () => moveTo(link));
        });

        // Kursor keluar dari menu -> indikator kembali ke link aktif
        menu.addEventListener('mouseleave', resetIndicator);

        // Fokus keluar dari menu -> indikator kembali ke link aktif
        menu.addEventListener('focusout', (event) => {
            if (!menu.contains(event.relatedTarget)) {
                resetIndicator();
            }
        });

        // Perbarui posisi saat ukuran layar atau font berubah
        window.addEventListener('resize', resetIndicator);

        if (document.fonts?.ready) {
            document.fonts.ready.then(resetIndicator);
        }


        // ---------- Posisi awal ----------

        resetIndicator();

        // Aktifkan animasi setelah posisi awal siap
        // (supaya indikator tidak "meluncur" saat halaman baru dimuat)
        requestAnimationFrame(() => {
            root.classList.add('sn-ready');
        });
    }

    // Jalankan untuk setiap navigasi di halaman
    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.sn-nav').forEach(initNavigation);
    });


    // =====================================================
    // 3. ANIMASI SCROLL SECTION
    //    Class "tampil" ditambahkan/dihapus oleh JS,
    //    animasinya sendiri diatur di CSS.
    // =====================================================

    // Browser lama tanpa IntersectionObserver: lewati semua animasi
    if (!('IntersectionObserver' in window)) return;


    // --- 3a. About: foto dari kiri, teks dari kanan ---
    // Class "tampil" dipasang saat section terlihat, dilepas saat tidak.
    function aktifkanAnimasiAbout() {
        const about = document.querySelector('.about');
        if (!about) return;

        const pengamat = new IntersectionObserver(
            (daftar) => {
                daftar.forEach((item) => {
                    item.target.classList.toggle('tampil', item.isIntersecting);
                });
            },
            { threshold: BATAS_TERLIHAT }
        );

        pengamat.observe(about);
    }


    // --- 3b. Home & Experience: animasi berulang ---
    // Animasi jalan lagi setiap kali pengunjung kembali ke section ini.
    function aktifkanAnimasiBerulang() {
        const daftarSection = document.querySelectorAll('#home, #experience');

        const pengamat = new IntersectionObserver(
            (daftar) => {
                daftar.forEach((item) => {
                    const cukupTerlihat = item.intersectionRatio >= BATAS_TERLIHAT;
                    const sudahKeluarLayar = !item.isIntersecting;

                    if (cukupTerlihat) {
                        // Mulai animasi
                        item.target.classList.add('tampil');
                    } else if (sudahKeluarLayar) {
                        // Reset, siap diputar lagi nanti
                        item.target.classList.remove('tampil');
                    }
                });
            },
            // 0 = mendeteksi saat keluar layar, BATAS_TERLIHAT = saat cukup terlihat
            { threshold: [0, BATAS_TERLIHAT] }
        );

        daftarSection.forEach((section) => pengamat.observe(section));
    }


    // --- 3c. Klik menu/logo saat sudah di section itu: putar ulang ---
    function aktifkanPutarUlangSaatKlik() {
        const daftarLink = document.querySelectorAll(
            'a[href="#home"], a[href="#experience"]'
        );

        daftarLink.forEach((link) => {
            link.addEventListener('click', () => {
                const section = document.querySelector(link.getAttribute('href'));

                if (section && section.classList.contains('tampil')) {
                    section.classList.remove('tampil');
                    void section.offsetWidth; // paksa browser mengulang animasi dari awal
                    section.classList.add('tampil');
                }
            });
        });
    }


    // Jalankan semua animasi
    aktifkanAnimasiAbout();
    aktifkanAnimasiBerulang();
    aktifkanPutarUlangSaatKlik();

})();