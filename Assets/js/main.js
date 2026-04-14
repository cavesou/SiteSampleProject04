/* ============================================
   TGD WEB Design - メインJavaScript
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ---- ハンバーガーメニュー ----
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuClose  = document.getElementById('menuClose');

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      mobileMenu.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });

    menuClose.addEventListener('click', () => {
      mobileMenu.classList.remove('is-open');
      document.body.style.overflow = '';
    });

    // メニュー内リンクをクリックで閉じる
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('is-open');
        document.body.style.overflow = '';
      });
    });

    // サービス サブメニュー アコーディオン
    const subTrigger = mobileMenu.querySelector('.mobile-menu__sub-trigger');
    if (subTrigger) {
      subTrigger.addEventListener('click', () => {
        const parent = subTrigger.closest('.mobile-menu__item--has-sub');
        const isOpen = parent.classList.toggle('is-open');
        subTrigger.setAttribute('aria-expanded', isOpen);
      });
    }
  }

  // ---- ヘッダー参照（スムーススクロール用） ----
  const header = document.getElementById('header');

  // ---- スムーススクロール（ヘッダー高さ分オフセット） ----
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      const headerHeight = header ? header.offsetHeight : 0;
      const targetY = target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    });
  });

  // ---- スクロールアニメーション（Intersection Observer） ----
  const animateItems = document.querySelectorAll(
    '.strengths__item, .service__content, .about__content'
  );

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  animateItems.forEach(item => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(24px)';
    item.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(item);
  });

  // is-visibleが付いたら表示
  const style = document.createElement('style');
  style.textContent = '.is-visible { opacity: 1 !important; transform: translateY(0) !important; }';
  document.head.appendChild(style);

  // ---- サービスエリア 縦書きコピー スクロール連動 ----
  const sideCopy       = document.getElementById('sideCopy');
  const serviceHeading = document.querySelector('.service-heading');
  const consultingCard = document.getElementById('service-consulting');

  if (sideCopy && serviceHeading && consultingCard) {
    const onScroll = () => {
      const headingRect    = serviceHeading.getBoundingClientRect();
      const consultingRect = consultingCard.getBoundingClientRect();

      if (headingRect.top > 0) {
        // サービスタイトルがまだ画面内 → 非表示
        sideCopy.style.transition = 'none';
        sideCopy.style.opacity    = '0';
        sideCopy.style.top        = '200px';
        sideCopy.style.transform  = 'translateY(0)';

      } else if (consultingRect.top > 0) {
        // サービスタイトル通過〜コンサル到達前 → 固定表示
        sideCopy.style.transition = 'opacity 0.6s ease';
        sideCopy.style.opacity    = '1';
        sideCopy.style.top        = '200px';
        sideCopy.style.transform  = 'translateY(0)';

      } else {
        // コンサルタイトルが上端を超えた → スクロールに乗って上昇 + フェードアウト
        const scrolledPast = -consultingRect.top;
        const fadeDistance = 300;
        const opacity      = Math.max(0, 1 - scrolledPast / fadeDistance);
        sideCopy.style.transition = 'none';
        sideCopy.style.opacity    = opacity;
        sideCopy.style.top        = '200px';
        sideCopy.style.transform  = `translateY(-${scrolledPast}px)`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---- 事例カルーセル（1枚ずつ・無限ループ・自動再生） ----
  (function () {
    const track    = document.getElementById('caseTrack');
    const prevBtn  = document.getElementById('casePrev');
    const nextBtn  = document.getElementById('caseNext');
    const dotsWrap = document.getElementById('caseDots');
    if (!track) return;

    const GAP  = 24;
    const REAL = track.querySelectorAll('.case__item').length; // 実カード数 = 6

    // ── 無限ループ用クローン生成 ──────────────────────
    // 末尾に全カードのクローンを追加（前進ループ用）
    const originals = [...track.querySelectorAll('.case__item')];
    originals.forEach(c => {
      const cl = c.cloneNode(true);
      cl.setAttribute('aria-hidden', 'true');
      track.appendChild(cl);
    });
    // 先頭に全カードのクローンを追加（後退ループ用）
    [...originals].reverse().forEach(c => {
      const cl = c.cloneNode(true);
      cl.setAttribute('aria-hidden', 'true');
      track.insertBefore(cl, track.firstChild);
    });
    // 結果: [clone1..6][real1..6][clone1..6]  計18枚
    // 実カードの開始インデックス = REAL(6)

    const OFFSET = REAL; // 実カード先頭のインデックス
    let idx = OFFSET;
    let autoTimer;

    function itemW() {
      return track.querySelectorAll('.case__item')[0].offsetWidth;
    }

    // ── 移動 ────────────────────────────────────────
    function moveTo(i, anim) {
      if (anim === false) {
        track.style.transition = 'none';
        track.offsetWidth; // reflow で transition:none を確定
      } else {
        track.style.transition = 'transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
      }
      track.style.transform = 'translateX(-' + (i * (itemW() + GAP)) + 'px)';
      idx = i;
      if (anim !== false) syncDots();
    }

    // ── 無限ループ補正（アニメーション終了後に実カードへ戻す） ──
    track.addEventListener('transitionend', () => {
      if (idx >= OFFSET + REAL) {
        moveTo(idx - REAL, false);
      } else if (idx < OFFSET) {
        moveTo(idx + REAL, false);
      }
      syncDots();
    });

    // ── ドット ──────────────────────────────────────
    function realIdx() {
      return ((idx - OFFSET) % REAL + REAL) % REAL;
    }

    function syncDots() {
      const ri = realIdx();
      dotsWrap.querySelectorAll('.case__dot').forEach((d, i) => {
        d.classList.toggle('is-active', i === ri);
      });
    }

    function buildDots() {
      dotsWrap.innerHTML = '';
      for (let i = 0; i < REAL; i++) {
        const b = document.createElement('button');
        b.className = 'case__dot';
        b.setAttribute('aria-label', (i + 1) + '件目');
        b.addEventListener('click', () => { stopAuto(); moveTo(OFFSET + i); startAuto(); });
        dotsWrap.appendChild(b);
      }
      syncDots();
    }

    // ── 自動再生 ────────────────────────────────────
    function startAuto() {
      stopAuto();
      autoTimer = setInterval(() => moveTo(idx + 1), 4000);
    }
    function stopAuto() { clearInterval(autoTimer); }

    // ── ボタン ──────────────────────────────────────
    prevBtn.addEventListener('click', () => { stopAuto(); moveTo(idx - 1); startAuto(); });
    nextBtn.addEventListener('click', () => { stopAuto(); moveTo(idx + 1); startAuto(); });

    // ホバーで一時停止
    const wrap = track.closest('.case__carousel-wrap');
    if (wrap) {
      wrap.addEventListener('mouseenter', stopAuto);
      wrap.addEventListener('mouseleave', startAuto);
    }

    // ── スワイプ（モバイル） ─────────────────────────
    let sx = 0;
    track.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; stopAuto(); }, { passive: true });
    track.addEventListener('touchend',   e => {
      const d = sx - e.changedTouches[0].clientX;
      if (Math.abs(d) > 50) moveTo(idx + (d > 0 ? 1 : -1));
      startAuto();
    }, { passive: true });

    // ── リサイズ時に位置を再計算 ─────────────────────
    let resizeT;
    window.addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => moveTo(idx, false), 200);
    });

    // ── 初期化 ──────────────────────────────────────
    moveTo(OFFSET, false);
    buildDots();
    startAuto();
  })();

  // ---- フェードスライドショー（20秒切り替え） ----
  const slides = document.querySelectorAll('.slide-item');
  if (slides.length > 0) {
    let current = 0;
    setInterval(() => {
      slides[current].classList.remove('is-active');
      current = (current + 1) % slides.length;
      slides[current].classList.add('is-active');
    }, 20000);
  }

  // ---- ヒーロー背景 有機ラインアニメーション ----
  (function () {
    const canvas = document.getElementById('heroCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0;

    function resize() {
      const hero = canvas.parentElement;
      W = canvas.width  = hero.offsetWidth;
      H = canvas.height = hero.offsetHeight;
    }

    // エッジ上の座標を返す（線がキャンバス外から入るよう pad 分オフセット）
    function edgePt(edge, pos, pad) {
      switch (edge) {
        case 'left':   return { x: -pad,   y: pos * H };
        case 'right':  return { x: W + pad, y: pos * H };
        case 'top':    return { x: pos * W, y: -pad    };
        case 'bottom': return { x: pos * W, y: H + pad };
      }
    }

    // hex → rgb 分解
    function hex2rgb(h) {
      return [
        parseInt(h.slice(1,3), 16),
        parseInt(h.slice(3,5), 16),
        parseInt(h.slice(5,7), 16),
      ];
    }

    // ── ライン定義 ──────────────────────────────────────────────────
    // entry / exit : { edge:'left'|'right'|'top'|'bottom', pos:0-1,
    //                  amp:ドリフト幅, speed:周期速度, phase:初期位相 }
    // cp1 / cp2    : ベジェ制御点。x/y は 0-1 の中心座標、
    //                rx/ry は軌道半径、sx/sy は速度、px/py は位相
    const LINES = [
      // ① プライマリブルー: 上→下、右寄りに大きく弧を描く
      {
        color: '#57c3e8', width: 30, opacity: 0.62,
        entry: { edge: 'top',    pos: 0.22, amp: 0.06, speed: 0.000080, phase: 0.0 },
        exit:  { edge: 'bottom', pos: 0.72, amp: 0.08, speed: 0.000065, phase: 1.3 },
        cp1: { x: 0.10, y: 0.30, rx: 0.13, ry: 0.11, sx: 0.000095, sy: 0.000072, px: 0.0, py: 0.0 },
        cp2: { x: 0.58, y: 0.68, rx: 0.16, ry: 0.13, sx: 0.000075, sy: 0.000108, px: 1.6, py: 2.1 },
      },
      // ② イエロー: 上中央→下左、逆方向に交差
      {
        color: '#ffcf5c', width: 38, opacity: 0.58,
        entry: { edge: 'top',    pos: 0.58, amp: 0.07, speed: 0.000068, phase: 2.2 },
        exit:  { edge: 'bottom', pos: 0.28, amp: 0.09, speed: 0.000090, phase: 0.6 },
        cp1: { x: 0.72, y: 0.22, rx: 0.11, ry: 0.15, sx: 0.000088, sy: 0.000078, px: 1.1, py: 3.2 },
        cp2: { x: 0.32, y: 0.78, rx: 0.14, ry: 0.11, sx: 0.000072, sy: 0.000098, px: 2.6, py: 1.0 },
      },
      // ③ ピンク: 左上→右中央、緩やかな S字
      {
        color: '#f09ea5', width: 24, opacity: 0.65,
        entry: { edge: 'left',  pos: 0.18, amp: 0.07, speed: 0.000092, phase: 1.6 },
        exit:  { edge: 'right', pos: 0.62, amp: 0.06, speed: 0.000074, phase: 3.0 },
        cp1: { x: 0.28, y: 0.08, rx: 0.15, ry: 0.13, sx: 0.000082, sy: 0.000115, px: 3.1, py: 0.6 },
        cp2: { x: 0.72, y: 0.48, rx: 0.11, ry: 0.16, sx: 0.000108, sy: 0.000082, px: 0.6, py: 2.6 },
      },
      // ④ ティール: 左下→上右端、上昇する大弧
      {
        color: '#1ca6d4', width: 40, opacity: 0.48,
        entry: { edge: 'left', pos: 0.78, amp: 0.06, speed: 0.000060, phase: 0.9 },
        exit:  { edge: 'top',  pos: 0.85, amp: 0.08, speed: 0.000100, phase: 2.9 },
        cp1: { x: 0.22, y: 0.88, rx: 0.13, ry: 0.11, sx: 0.000098, sy: 0.000070, px: 2.1, py: 1.1 },
        cp2: { x: 0.68, y: 0.38, rx: 0.16, ry: 0.14, sx: 0.000070, sy: 0.000092, px: 0.9, py: 3.6 },
      },
      // ⑤ ライトブルー: 下左→右上、緩い上昇カーブ
      {
        color: '#c2e1ec', width: 28, opacity: 0.80,
        entry: { edge: 'bottom', pos: 0.12, amp: 0.08, speed: 0.000078, phase: 3.6 },
        exit:  { edge: 'right',  pos: 0.32, amp: 0.07, speed: 0.000062, phase: 1.1 },
        cp1: { x: 0.18, y: 0.72, rx: 0.12, ry: 0.15, sx: 0.000090, sy: 0.000098, px: 1.6, py: 2.1 },
        cp2: { x: 0.62, y: 0.22, rx: 0.14, ry: 0.12, sx: 0.000082, sy: 0.000080, px: 4.1, py: 0.4 },
      },
      // ⑥ ネイビー: 上右→右下、右端をなぞる弧
      {
        color: '#1a1f36', width: 22, opacity: 0.38,
        entry: { edge: 'top',   pos: 0.82, amp: 0.05, speed: 0.000072, phase: 2.6 },
        exit:  { edge: 'right', pos: 0.82, amp: 0.07, speed: 0.000088, phase: 0.3 },
        cp1: { x: 0.82, y: 0.14, rx: 0.10, ry: 0.13, sx: 0.000100, sy: 0.000072, px: 0.6, py: 1.9 },
        cp2: { x: 0.92, y: 0.58, rx: 0.08, ry: 0.15, sx: 0.000082, sy: 0.000110, px: 3.1, py: 0.8 },
      },
    ];

    function drawLine(line, now) {
      const pad  = line.width;
      const ePos = line.entry.pos + Math.sin(now * line.entry.speed + line.entry.phase) * line.entry.amp;
      const xPos = line.exit.pos  + Math.sin(now * line.exit.speed  + line.exit.phase)  * line.exit.amp;

      const ep = edgePt(line.entry.edge, ePos, pad);
      const xp = edgePt(line.exit.edge,  xPos, pad);

      const c1 = line.cp1;
      const c2 = line.cp2;
      const cp1x = (c1.x + Math.sin(now * c1.sx + c1.px) * c1.rx) * W;
      const cp1y = (c1.y + Math.cos(now * c1.sy + c1.py) * c1.ry) * H;
      const cp2x = (c2.x + Math.sin(now * c2.sx + c2.px) * c2.rx) * W;
      const cp2y = (c2.y + Math.cos(now * c2.sy + c2.py) * c2.ry) * H;

      const [r, g, b] = hex2rgb(line.color);

      ctx.beginPath();
      ctx.moveTo(ep.x, ep.y);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, xp.x, xp.y);
      ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + line.opacity + ')';
      ctx.lineWidth   = line.width;
      ctx.lineCap     = 'round';
      ctx.stroke();
    }

    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      LINES.forEach(l => drawLine(l, now));
      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    requestAnimationFrame(draw);
  })();

  // ---- コンタクトフォーム ----
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = '送信中...';
      btn.disabled = true;

      try {
        const res = await fetch('contact.php', {
          method: 'POST',
          body: new FormData(contactForm)
        });
        const data = await res.json();

        if (data.success) {
          btn.textContent = '送信しました！';
          btn.style.backgroundColor = '#4caf50';
          btn.style.borderColor = '#4caf50';
          contactForm.reset();
          setTimeout(() => {
            btn.textContent = originalText;
            btn.style.backgroundColor = '';
            btn.style.borderColor = '';
            btn.disabled = false;
          }, 4000);
        } else {
          btn.textContent = data.message || '送信に失敗しました';
          btn.style.backgroundColor = '#e53935';
          btn.style.borderColor = '#e53935';
          setTimeout(() => {
            btn.textContent = originalText;
            btn.style.backgroundColor = '';
            btn.style.borderColor = '';
            btn.disabled = false;
          }, 4000);
        }
      } catch (err) {
        btn.textContent = '通信エラーが発生しました';
        btn.style.backgroundColor = '#e53935';
        btn.style.borderColor = '#e53935';
        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.backgroundColor = '';
          btn.style.borderColor = '';
          btn.disabled = false;
        }, 4000);
      }
    });
  }

});
