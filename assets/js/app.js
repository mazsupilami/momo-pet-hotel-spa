// Giao diện và xử lý từng trang. Trang hiện tại lấy từ <body data-page="...">.
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const page = document.body.dataset.page;

  // ---------- Tiện ích ----------
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (name) => `<svg class="i" aria-hidden="true"><use href="assets/img/icons.svg?v=20261129o#${name}"/></svg>`;
  const money = (n) => Number(n).toLocaleString("vi-VN") + "đ";
  // Phụ thu theo cân nặng: dưới 10 kg giá niêm yết, 10–20 kg +30%, trên 20 kg +60%
  const WEIGHT_TIERS = [1, 1.3, 1.6];
  const roundK = (n) => Math.round(n / 1000) * 1000;
  const ZALO_URL = "https://zalo.me/0968198406";
  const pad = (n) => String(n).padStart(2, "0");
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const dateVN = (iso) => {
    const [y, m, d] = String(iso).split("-");
    return `${d}/${m}/${y}`;
  };
  const TIME_SLOTS = Array.from({ length: 12 }, (_, i) => `${pad(i + 8)}:00`);
  const timeOptions = (selected) =>
    TIME_SLOTS.map((t) => `<option value="${t}"${t === selected ? " selected" : ""}>${t}</option>`).join("");

  const STATUS = {
    pending: "Chờ xác nhận",
    confirmed: "Đã xác nhận",
    done: "Hoàn thành",
    cancelled: "Đã hủy",
  };
  const statusBadge = (st) => `<span class="status ${esc(st || "pending")}">${STATUS[st] || STATUS.pending}</span>`;

  const pwField = (id, name, label, autocomplete) => `
    <div class="field"><label for="${id}">${label}</label>
      <div class="pw-wrap"><input id="${id}" name="${name}" type="password" required minlength="6" autocomplete="${autocomplete}">
        <button type="button" class="pw-toggle" aria-label="Hiện mật khẩu" aria-pressed="false">${ic("eye")}</button></div></div>`;

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".pw-toggle");
    if (!btn) return;
    const input = btn.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", String(show));
    btn.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
    btn.innerHTML = ic(show ? "eye-off" : "eye");
    input.focus();
  });

  const wantsAdmin = () => new URLSearchParams(location.search).get("next") === "admin";
  const afterLogin = async () => location.replace((await DB.isAdmin()) ? "admin.html" : "account.html");

  function authNotice(html, isError = false) {
    const el = $("#auth-notice");
    if (!el) return;
    el.hidden = !html;
    el.classList.toggle("error", isError);
    el.innerHTML = html || "";
  }

  let toastTimer;
  function toast(message, isError = false) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.toggle("error", isError);
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
  }

  function showDbNotice() {
    const el = $("#db-notice");
    if (el && !DB.isConfigured()) {
      el.hidden = false;
      el.textContent = "Website chưa kết nối được Supabase nên chưa lưu được lịch hẹn. Xem hướng dẫn ở DATABASE.md mục 4.";
    }
  }

  async function withButton(button, busyText, task) {
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = busyText;
    try {
      return await task();
    } finally {
      button.disabled = false;
      button.innerHTML = original;
    }
  }

  async function refreshBookingCount() {
    const badge = $("#booking-count");
    if (!badge) return;
    // Tài khoản quản trị không có lịch hẹn cá nhân: lịch đặt hộ khách quản lý trong trang Quản trị
    if (await DB.isAdmin()) {
      badge.hidden = true;
      return;
    }
    const count = await DB.countMyBookings();
    badge.textContent = count;
    badge.hidden = count === 0;
  }

  const serviceCard = (s) => `
    <a class="svc-card" href="service.html?id=${Number(s.id)}">
      <div class="svc-media"><img src="${esc(s.image_url)}" alt="${esc(s.name)}" loading="lazy"><span class="svc-tag">${esc(s.category)}</span></div>
      <div class="svc-body">
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.short_desc)}</p>
        <div class="svc-meta"><span>${ic("clock")} ${esc(s.duration)}</span></div>
        <div class="svc-foot">
          <span class="price">${money(s.price)} <small>/ ${esc(s.unit)}</small></span>
          <span class="link-arrow">Đặt lịch ${ic("arrow")}</span>
        </div>
      </div>
    </a>`;

  // ---------- Header ----------
  // ---------- Menu tài khoản (nút góc phải): vai trò, lịch hẹn sắp tới, đăng xuất ngay tại chỗ ----------
  async function refreshAccountLink() {
    const label = $("#account-label");
    const drop = $("#account-drop");
    if (!label || !drop) return;
    let auth = { loggedIn: false, user: null };
    let admin = false;
    let name = "";
    let upcoming = [];
    try {
      auth = await DB.getAuth();
      if (auth.loggedIn) admin = await DB.isAdmin();
      if (auth.loggedIn && !admin) {
        const p = await DB.getProfile().catch(() => null);
        name = (p && p.full_name) || auth.email.split("@")[0];
      }
      // Lịch sắp tới của khách (kể cả phiên khách chưa đăng ký); admin không có lịch riêng
      if (auth.user && !admin) {
        const list = await DB.getMyBookings().catch(() => []);
        upcoming = list.filter((b) => ["pending", "confirmed"].includes(b.status) && (b.end_date || b.booking_date) >= todayISO());
      }
    } catch {}
    label.textContent = !auth.loggedIn ? "Đăng nhập" : admin ? "Quản trị" : name;
    const item = (href, icon, text, extra = "") => `<a href="${href}" role="menuitem">${ic(icon)}<span>${text}</span>${extra}</a>`;
    const tourBtn = `<button type="button" role="menuitem" data-act="tour">${ic("star")}<span>Xem lại hướng dẫn nhanh</span></button>`;
    const logoutBtn = `<button type="button" role="menuitem" data-act="logout" class="danger">${ic("logout")}<span>Đăng xuất</span></button>`;
    const bookingList = upcoming.length
      ? `<div class="acc-bookings"><span class="acc-title">Lịch hẹn sắp tới</span>${upcoming
          .slice(0, 3)
          .map(
            (b) => `<a href="bookings.html" role="menuitem"><strong>${esc(b.services ? b.services.name : "Lịch hẹn")}</strong><small>${dateVN(b.booking_date)}${b.end_date ? " → " + dateVN(b.end_date) : ""} · ${String(b.booking_time).slice(0, 5)} · ${STATUS[b.status] || ""}</small></a>`
          )
          .join("")}</div>`
      : "";
    let html;
    if (!auth.loggedIn) {
      html = `<div class="acc-head"><span class="acc-role">Khách</span><strong>Bạn chưa đăng nhập</strong><small>${upcoming.length ? "Lịch hẹn đang lưu trên trình duyệt này" : "Đặt lịch không cần tài khoản"}</small></div>
        ${bookingList}
        <div class="acc-items">${item("bookings.html", "calendar", "Lịch hẹn của tôi", upcoming.length ? `<span class="badge">${upcoming.length}</span>` : "")}${item("login.html", "user", "Đăng nhập")}${item("register.html", "users", "Tạo tài khoản")}${tourBtn}</div>`;
    } else if (admin) {
      html = `<div class="acc-head"><span class="acc-role admin">Quản trị viên</span><strong>Tài khoản quản trị</strong><small>Quản lý lịch hẹn, giá, khách hàng</small></div>
        <div class="acc-items">${item("admin.html", "shield", "Trang quản trị")}${item("admin.html#tao-lich", "calendar", "Tạo lịch hẹn cho khách")}${item("account.html", "lock", "Đổi mật khẩu")}${logoutBtn}</div>`;
    } else {
      html = `<div class="acc-head"><span class="acc-role">Khách hàng</span><strong>${esc(name)}</strong><small>${esc(auth.email)}</small></div>
        ${bookingList}
        <div class="acc-items">${item("account.html", "user", "Tài khoản của tôi")}${item("bookings.html", "calendar", "Lịch hẹn của tôi", upcoming.length ? `<span class="badge">${upcoming.length}</span>` : "")}${item("services.html", "paw", "Đặt lịch mới")}${tourBtn}${logoutBtn}</div>`;
    }
    drop.innerHTML = html;
  }

  function initAccountMenu() {
    const btn = $("#account-link");
    const drop = $("#account-drop");
    if (!btn || !drop) return;
    const close = () => {
      drop.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = drop.hidden;
      drop.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
    });
    drop.addEventListener("click", async (e) => {
      const b = e.target.closest("button[data-act]");
      if (!b) return;
      close();
      if (b.dataset.act === "tour") startTour(true);
      if (b.dataset.act === "logout") {
        await DB.signOut();
        toast("Đã đăng xuất.");
        if (["account", "admin", "bookings"].includes(page)) location.href = "index.html";
        else setTimeout(() => location.reload(), 400);
      }
    });
    document.addEventListener("click", (e) => {
      if (!drop.hidden && !e.target.closest("#account-menu")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drop.hidden) {
        close();
        btn.focus();
      }
    });
  }

  // ---------- Hướng dẫn nhanh lần đầu (xem lại trong menu tài khoản) ----------
  const TOUR_KEY = "momo-tour-v1";
  const TOUR_STEPS = [
    { sel: ".nav", mobile: ".nav-toggle", title: "Menu chính", text: "Rê chuột vào Về chúng tôi, Dịch vụ & Giá, Cẩm nang để mở các mục chi tiết. Trên điện thoại, bấm ☰ để mở menu." },
    { sel: "#header-book", mobile: ".nav-toggle", title: "Đặt lịch trong 1 phút", text: "Chọn gói, điền thông tin bé và ngày giờ. Không cần tạo tài khoản; lễ tân xác nhận qua Zalo trong 30 phút." },
    { sel: "#account-menu", title: "Tài khoản & lịch hẹn", text: "Bấm vào đây để đăng nhập, xem lịch hẹn sắp tới, đăng xuất hoặc xem lại hướng dẫn này." },
    { sel: ".social-rail", title: "Liên hệ nhanh", text: "Chat Zalo, Messenger hoặc gọi hotline 0968 198 406. Facebook, Instagram, YouTube của tiệm cũng ở đây." },
    { sel: ".cb-launcher", title: "Trợ lý Momo (AI)", text: "Hỏi giá, giờ mở cửa, cách chăm bé… Trợ lý trả lời ngay, cần người thật thì chuyển sang Zalo." },
  ];
  let tourState = null;
  function endTour() {
    if (!tourState) return;
    tourState.layer.remove();
    window.removeEventListener("resize", tourState.place);
    window.removeEventListener("scroll", tourState.place, true);
    document.removeEventListener("keydown", tourState.key);
    tourState = null;
    try {
      localStorage.setItem(TOUR_KEY, "1");
    } catch {}
  }
  function startTour(force = false) {
    if (tourState || page === "admin") return;
    // ?notour: tắt hướng dẫn (dùng khi chụp ảnh màn hình cho báo cáo)
    if (!force && new URLSearchParams(location.search).has("notour")) return;
    if (!force) {
      try {
        if (localStorage.getItem(TOUR_KEY)) return;
      } catch {
        return;
      }
      // Tab đang chạy nền (chưa hiển thị): đợi người dùng mở tab rồi mới hiện
      if (document.hidden) {
        document.addEventListener("visibilitychange", () => setTimeout(() => startTour(false), 600), { once: true });
        return;
      }
    }
    const visible = (el) => el && el.getClientRects().length && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== "hidden";
    // Chọn bước theo bố cục hiện tại (máy tính / điện thoại); gọi lại khi đổi kích thước màn hình
    const buildSteps = () => {
      const small = window.matchMedia("(max-width: 880px)").matches;
      return TOUR_STEPS.map((s) => ({ ...s, el: document.querySelector(small && s.mobile ? s.mobile : s.sel) })).filter(
        (s, i, arr) => visible(s.el) && arr.findIndex((x) => x.el === s.el) === i
      );
    };
    let steps = buildSteps();
    if (!steps.length) return;
    const layer = document.createElement("div");
    layer.className = "tour";
    layer.innerHTML = `<div class="tour-ring"></div><div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <span class="tour-count"></span><h3 id="tour-title"></h3><p></p>
      <div class="tour-actions"><button type="button" class="btn btn-small btn-outline" data-t="skip">Bỏ qua</button><span></span><button type="button" class="btn btn-small btn-outline" data-t="prev">Quay lại</button><button type="button" class="btn btn-small" data-t="next">Tiếp</button></div></div>`;
    document.body.append(layer);
    const ring = layer.querySelector(".tour-ring");
    const card = layer.querySelector(".tour-card");
    let i = 0;
    const place = () => {
      if (!visible(steps[i].el)) {
        const title = steps[i].title;
        steps = buildSteps();
        if (!steps.length) return endTour();
        const same = steps.findIndex((x) => x.title === title);
        i = same >= 0 ? same : Math.min(i, steps.length - 1);
        return show();
      }
      const r = steps[i].el.getBoundingClientRect();
      const pad = 6;
      Object.assign(ring.style, { top: r.top - pad + "px", left: r.left - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
      const cw = Math.min(320, window.innerWidth - 24);
      card.style.width = cw + "px";
      const ch = card.offsetHeight;
      let top = r.bottom + 14;
      if (top + ch > window.innerHeight - 12) top = Math.max(12, r.top - ch - 14);
      let left = r.left + r.width / 2 - cw / 2;
      if (r.left < 120) left = r.right + 14 <= window.innerWidth - cw - 12 ? r.right + 14 : left;
      if (r.left < 120 && r.right + 14 + cw < window.innerWidth) top = Math.min(Math.max(12, r.top), window.innerHeight - ch - 12);
      left = Math.max(12, Math.min(left, window.innerWidth - cw - 12));
      Object.assign(card.style, { top: top + "px", left: left + "px" });
    };
    const show = () => {
      const s = steps[i];
      card.querySelector(".tour-count").textContent = `Hướng dẫn nhanh · ${i + 1}/${steps.length}`;
      card.querySelector("h3").textContent = s.title;
      card.querySelector("p").textContent = s.text;
      card.querySelector('[data-t="prev"]').hidden = i === 0;
      card.querySelector('[data-t="next"]').textContent = i === steps.length - 1 ? "Bắt đầu sử dụng" : "Tiếp";
      place();
      card.querySelector('[data-t="next"]').focus();
    };
    const key = (e) => {
      if (e.key === "Escape") endTour();
      if (e.key === "ArrowRight") card.querySelector('[data-t="next"]').click();
      if (e.key === "ArrowLeft" && i > 0) card.querySelector('[data-t="prev"]').click();
    };
    layer.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-t]");
      if (!b) return;
      if (b.dataset.t === "skip") return endTour();
      if (b.dataset.t === "prev") i = Math.max(0, i - 1);
      if (b.dataset.t === "next") {
        if (i === steps.length - 1) return endTour();
        i += 1;
      }
      show();
    });
    tourState = { layer, place, key };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("keydown", key);
    show();
  }

  function initHeader() {
    const current = page === "service" ? "services" : page === "article" ? "news" : page;
    // Lịch hẹn nằm trong menu tài khoản nên trang Lịch hẹn đánh dấu nút tài khoản
    const authPages = ["account", "login", "register", "forgot", "reset", "bookings"];
    if (authPages.includes(current) && $("#account-link")) $("#account-link").setAttribute("aria-current", "page");
    const link = $(`.nav [data-nav="${current}"]`);
    if (link) link.setAttribute("aria-current", "page");

    const toggle = $(".nav-toggle");
    const nav = $("#nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "✕" : "☰";
    });

    // Menu sổ xuống: rê chuột (CSS) hoặc bấm mũi tên; Esc, bấm ra ngoài hay chọn mục thì đóng.
    const items = [...nav.querySelectorAll(".has-menu")];
    const closeAll = (except) =>
      items.forEach((it) => {
        if (it === except) return;
        it.classList.remove("open");
        it.querySelector(".sub-toggle").setAttribute("aria-expanded", "false");
      });
    items.forEach((it) => {
      const btn = it.querySelector(".sub-toggle");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        it.classList.remove("closed");
        const open = !it.classList.contains("open");
        closeAll(it);
        it.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", String(open));
      });
      it.addEventListener("mouseleave", () => it.classList.remove("closed"));
      it.addEventListener("focusout", (e) => {
        if (!it.contains(e.relatedTarget)) it.classList.remove("closed");
      });
      it.querySelectorAll(".mega a").forEach((a) =>
        a.addEventListener("click", () => {
          closeAll();
          it.classList.add("closed");
          a.blur();
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.textContent = "☰";
        })
      );
    });
    document.addEventListener("click", (e) => {
      if (!nav.contains(e.target)) closeAll();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const open = items.find((it) => it.classList.contains("open") || it.contains(document.activeElement));
      closeAll();
      if (open) {
        open.classList.add("closed");
        open.querySelector(".nav-link").focus();
      }
    });
  }



  // Giờ hẹn hôm nay đã qua (chừa 30 phút để tiệm chuẩn bị)
  function isPastSlot(date, time) {
    if (date !== todayISO()) return date < todayISO();
    const [h, m] = String(time).split(":").map(Number);
    const now = new Date();
    return h * 60 + m < now.getHours() * 60 + now.getMinutes() + 30;
  }

  // ---------- Lưu trú nhiều ngày ----------
  // Loại gói theo đơn vị giá: "stay" = khách sạn (theo đêm), "day" = trông giữ (theo ngày), "slot" = theo lần.
  const svcKind = (s) => {
    const u = String((s && s.unit) || "").trim().toLowerCase();
    return u === "đêm" ? "stay" : u === "ngày" ? "day" : "slot";
  };
  const weightFactor = (kg) => (kg > 20 ? WEIGHT_TIERS[2] : kg >= 10 ? WEIGHT_TIERS[1] : WEIGHT_TIERS[0]);
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (iso, n) => {
    const [y, m, d] = iso.split("-").map(Number);
    return isoDate(new Date(y, m - 1, d + n));
  };
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  // Số đêm (khách sạn) hoặc số ngày (trông giữ); gói theo lần = 1
  const stayCount = (kind, start, end) => (kind === "slot" || !end ? 1 : kind === "stay" ? daysBetween(start, end) : daysBetween(start, end) + 1);
  const qtyUnit = (kind) => (kind === "stay" ? "đêm" : kind === "day" ? "ngày" : "lần");
  function estimateBooking(service, kg, start, end) {
    const kind = svcKind(service);
    const qty = Math.max(1, stayCount(kind, start, end));
    const k = weightFactor(Number(kg) || 0);
    const base = roundK(Number(service.price) * qty * k);
    const discount = kind === "stay" && qty >= 5 ? roundK(base * 0.1) : 0;
    return { kind, qty, k, base, discount, total: base - discount };
  }
  // "01/12/2026 → 07/12/2026 (6 đêm)" hoặc một ngày
  function rangeText(b, service) {
    if (!b.end_date) return dateVN(b.booking_date);
    const kind = svcKind(service) === "slot" ? "day" : svcKind(service);
    return `${dateVN(b.booking_date)} → ${dateVN(b.end_date)} (${stayCount(kind, b.booking_date, b.end_date)} ${qtyUnit(kind)})`;
  }

  // ---------- Cấu hình chung ----------
  const CFG = window.APP_CONFIG || {};
  const STORE = { lat: Number(CFG.STORE_LAT) || 10.7535, lon: Number(CFG.STORE_LON) || 106.7057 };
  const STORE_ADDR = "177 Tôn Thất Thuyết, Phường Khánh Hội, TP. Hồ Chí Minh";

  // ---------- Captcha chống spam (Cloudflare Turnstile) ----------
  let turnstileLoading = null;
  function loadTurnstile() {
    if (!turnstileLoading)
      turnstileLoading = new Promise((resolve, reject) => {
        const sc = document.createElement("script");
        sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        sc.async = true;
        sc.onload = () => resolve(window.turnstile);
        sc.onerror = () => reject(new Error("Không tải được captcha."));
        document.head.append(sc);
      });
    return turnstileLoading;
  }
  // Gắn captcha vào form (ô [data-captcha]). Không cấu hình khóa thì trả về token null, form chạy như cũ.
  function mountCaptcha(form) {
    const box = form && form.querySelector("[data-captcha]");
    if (!CFG.TURNSTILE_SITE_KEY || !box) return { token: () => null, reset() {} };
    box.hidden = false;
    let token = null;
    let id = null;
    loadTurnstile()
      .then((ts) => {
        id = ts.render(box, {
          sitekey: CFG.TURNSTILE_SITE_KEY,
          language: "vi",
          callback: (t) => (token = t),
          "expired-callback": () => (token = null),
        });
      })
      .catch(() => (box.textContent = "Không tải được captcha, vui lòng tải lại trang."));
    return {
      token() {
        if (!token) throw new Error('Vui lòng tích ô xác nhận "Tôi không phải robot".');
        return token;
      },
      reset() {
        token = null;
        if (id !== null && window.turnstile) window.turnstile.reset(id);
      },
    };
  }

  // ---------- Thêm vào lịch (Google Calendar, file .ics) ----------
  function calendarLinks(b, serviceName) {
    const [y, m, d] = String(b.booking_date).split("-").map(Number);
    const [hh, mm] = String(b.booking_time).split(":").map(Number);
    // Giờ Việt Nam (UTC+7) -> UTC
    const start = new Date(Date.UTC(y, m - 1, d, hh - 7, mm));
    let end = new Date(start.getTime() + 60 * 60000);
    if (b.end_date) {
      const [y2, m2, d2] = String(b.end_date).split("-").map(Number);
      end = new Date(Date.UTC(y2, m2 - 1, d2, hh - 7 + 1, mm));
    }
    const fmt = (dt) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const title = `Momo Pet: ${serviceName} cho bé ${b.pet_name}`;
    const details = `Lịch hẹn tại Momo Pet Hotel & Spa. Mang theo sổ tiêm phòng của bé. Hotline/Zalo 0968 198 406.`;
    const g = new URL("https://calendar.google.com/calendar/render");
    g.searchParams.set("action", "TEMPLATE");
    g.searchParams.set("text", title);
    g.searchParams.set("dates", `${fmt(start)}/${fmt(end)}`);
    g.searchParams.set("details", details);
    g.searchParams.set("location", STORE_ADDR);
    const icsText = (t) => String(t).replace(/([,;\\])/g, "\\$1");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Momo Pet Hotel & Spa//VI", "BEGIN:VEVENT",
      `UID:momo-${b.id || Date.now()}@momo-pet`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${icsText(title)}`, `DESCRIPTION:${icsText(details)}`, `LOCATION:${icsText(STORE_ADDR)}`,
      "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Sắp đến giờ hẹn ở Momo", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const icsHref = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
    // Một nút chính (Google Calendar), kèm link nhỏ tải file lịch cho iPhone/Outlook
    return `<span class="cal-links">
      <a class="btn btn-small btn-outline" href="${esc(g.toString())}" target="_blank" rel="noopener">${ic("calendar")} Thêm vào lịch</a>
      <small class="cal-alt">Dùng iPhone hoặc Outlook? <a href="${icsHref}" download="momo-lich-hen.ics">Tải về lịch</a></small>
    </span>`;
  }

  // ---------- Đưa đón: tính khoảng cách bằng OpenStreetMap (Nominatim + OSRM) ----------
  const pickupFee = (km) => (km <= 3 ? 0 : Math.ceil(km - 3) * 10000);
  // Rút gọn tên địa chỉ của OpenStreetMap: bỏ "Việt Nam", mã bưu chính, tên thành phố
  const shortPlace = (name) =>
    String(name)
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t && !/^(Việt Nam|\d{5,6}|Thành phố Hồ Chí Minh)$/.test(t))
      .slice(0, 4)
      .join(", ");
  // Tìm tối đa 5 địa chỉ gợi ý trong TP.HCM (gọi khi khách bấm nút, không gọi theo từng phím gõ)
  async function searchAddress(addr) {
    const noNumber = addr.replace(/^\s*[\d\/\-]+[a-zA-Z]?\s*/, "");
    const tries = [...new Set([addr, noNumber, noNumber.split(",")[0].trim()])].filter((q) => q.length >= 3);
    for (const q of tries) {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=vn&accept-language=vi&viewbox=106.55,10.95,106.90,10.60&bounded=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const list = await res.json();
      if (list.length) {
        const seen = new Set();
        return list
          .map((h) => ({ lat: Number(h.lat), lon: Number(h.lon), label: shortPlace(h.display_name) }))
          .filter((c) => !seen.has(c.label) && seen.add(c.label));
      }
    }
    return [];
  }
  async function reverseGeocode(lat, lon) {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&accept-language=vi&lat=${lat}&lon=${lon}`);
    const j = res.ok ? await res.json() : null;
    return j && j.display_name ? j.display_name.split(",").slice(0, 3).join(",") : `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  }
  async function routeKm(lat, lon) {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${STORE.lon},${STORE.lat};${lon},${lat}?overview=false`);
    const j = res.ok ? await res.json() : null;
    if (!j || j.code !== "Ok" || !j.routes.length) throw new Error("Không tính được quãng đường, vui lòng thử lại.");
    return j.routes[0].distance / 1000;
  }
  function setupPickup(form) {
    const box = $("#pickup-box");
    const out = $("#pickup-result");
    if (!box) return () => null;
    let info = null;
    const show = (html, err = false) => {
      out.innerHTML = html;
      out.classList.toggle("error", err);
    };
    form.pickup.addEventListener("change", () => {
      box.hidden = !form.pickup.checked;
      if (form.pickup.checked) form.pickup_address.focus();
    });
    let candidates = [];
    const listBox = document.createElement("div");
    listBox.className = "pickup-list";
    listBox.hidden = true;
    out.before(listBox);
    form.pickup_address.addEventListener("input", () => {
      info = null;
      candidates = [];
      listBox.hidden = true;
    });
    function showCandidates(list) {
      candidates = list;
      listBox.innerHTML = `<p class="muted">Chọn đúng địa chỉ của bạn:</p>${list
        .map((c, i) => `<button type="button" data-i="${i}">${ic("pin")} ${esc(c.label)}</button>`)
        .join("")}`;
      listBox.hidden = false;
      show("Có nhiều địa chỉ trùng tên, vui lòng chọn một địa chỉ ở trên.");
    }
    listBox.addEventListener("click", async (e) => {
      const b = e.target.closest("button[data-i]");
      if (!b) return;
      const c = candidates[Number(b.dataset.i)];
      listBox.hidden = true;
      try {
        await calcFrom(c.lat, c.lon, form.pickup_address.value.trim(), c.label);
      } catch (err) {
        show(esc(err.message), true);
      }
    });
    async function calcFrom(lat, lon, address, label) {
      const km = await routeKm(lat, lon);
      if (km > 15) {
        info = null;
        show(`Địa chỉ cách tiệm khoảng <strong>${km.toFixed(1)} km</strong>, ngoài khu vực đưa đón. Vui lòng nhắn <a href="${ZALO_URL}" target="_blank" rel="noopener">Zalo</a> để lễ tân sắp xếp.`, true);
        return null;
      }
      const fee = pickupFee(km);
      info = { km, fee, address, label: label || address };
      show(`${ic("pin")} <span><strong>${esc(label || address)}</strong><br>Cách tiệm khoảng <strong>${km.toFixed(1).replace(".", ",")} km</strong> · Phí đưa đón: <strong>${fee ? money(fee) : "Miễn phí"}</strong> (mỗi chiều)</span>`);
      return info;
    }
    $("#pickup-calc").addEventListener("click", async (e) => {
      const addr = form.pickup_address.value.trim();
      if (addr.length < 5) return show("Nhập địa chỉ đón bé trước.", true);
      try {
        await withButton(e.currentTarget, "Đang tìm…", async () => {
          const list = await searchAddress(addr);
          if (!list.length) throw new Error("Không tìm thấy địa chỉ. Hãy ghi rõ số nhà, tên đường và phường.");
          if (list.length === 1) await calcFrom(list[0].lat, list[0].lon, addr, list[0].label);
          else showCandidates(list);
        });
      } catch (err) {
        show(esc(err.message), true);
      }
    });
    $("#pickup-geo").addEventListener("click", (e) => {
      if (!navigator.geolocation) return show("Trình duyệt không hỗ trợ lấy vị trí.", true);
      const btn = e.currentTarget;
      btn.disabled = true;
      show("Đang lấy vị trí của bạn…");
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude: lat, longitude: lon } = pos.coords;
            const address = await reverseGeocode(lat, lon);
            form.pickup_address.value = address.slice(0, 120);
            await calcFrom(lat, lon, form.pickup_address.value, form.pickup_address.value);
          } catch (err) {
            show(esc(err.message), true);
          }
          btn.disabled = false;
        },
        () => {
          btn.disabled = false;
          show("Không lấy được vị trí. Bạn hãy cho phép truy cập vị trí hoặc nhập địa chỉ.", true);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
    // Trả về thông tin đưa đón khi gửi form (tự tính nếu khách chưa bấm "Tính phí").
    return async () => {
      if (!form.pickup.checked) return null;
      const addr = form.pickup_address.value.trim();
      if (addr.length < 5) throw new Error("Vui lòng nhập địa chỉ đón bé.");
      if (info && info.address === addr) return info;
      const list = candidates.length ? candidates : await searchAddress(addr);
      if (!list.length) throw new Error("Không tìm thấy địa chỉ đón bé. Hãy ghi rõ tên đường và phường.");
      if (list.length > 1) {
        showCandidates(list);
        throw new Error("Vui lòng chọn đúng địa chỉ đón bé trong danh sách gợi ý.");
      }
      const r = await calcFrom(list[0].lat, list[0].lon, addr, list[0].label);
      if (!r) throw new Error("Địa chỉ ngoài khu vực đưa đón, vui lòng nhắn Zalo.");
      return r;
    };
  }

  // ---------- Thời tiết TP.HCM (Open-Meteo, không cần khóa) ----------
  const WEATHER_TEXT = (c) =>
    c === 0 ? "Trời quang" : c <= 2 ? "Ít mây" : c === 3 ? "Nhiều mây" : c <= 48 ? "Sương mù" : c <= 57 ? "Mưa phùn" : c <= 67 ? "Có mưa" : c <= 82 ? "Mưa rào" : "Có dông";
  async function initWeather() {
    const box = $("#weather");
    if (!box) return;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${STORE.lat}&longitude=${STORE.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,precipitation&daily=uv_index_max,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=1`;
      const res = await fetch(url);
      if (!res.ok) return;
      const w = await res.json();
      const c = w.current;
      const uv = w.daily.uv_index_max[0];
      const rain = w.daily.precipitation_probability_max[0];
      const code = Number(c.weather_code);
      let tip;
      if (c.precipitation > 0 || code >= 51) tip = "Trời mưa: lau khô lông và bàn chân bé sau khi ra ngoài. Xe đưa đón của Momo có áo mưa cho bé.";
      else if (c.apparent_temperature >= 35) tip = 'Nắng nóng: dắt bé đi dạo trước 9:00 hoặc sau 17:00, luôn mang theo nước. <a href="bai-viet.html?slug=giu-be-mat-me-mua-nang-nong">Xem mẹo giữ bé mát mẻ</a>';
      else if (uv >= 8) tip = "Chỉ số UV cao: tránh cho bé ra nắng gắt buổi trưa, nhất là bé lông trắng, lông ngắn.";
      else if (rain >= 60) tip = "Chiều nay dễ có mưa: nên đặt lịch spa buổi sáng hoặc chọn đưa đón tận nhà.";
      else tip = "Thời tiết dễ chịu, rất hợp để dắt bé đi dạo.";
      box.innerHTML = `
        <div class="weather-now"><span class="weather-temp">${Math.round(c.temperature_2m)}°C</span>
          <span><strong>Sài Gòn hôm nay · ${WEATHER_TEXT(code)}</strong><small>Cảm giác như ${Math.round(c.apparent_temperature)}°C · Độ ẩm ${c.relative_humidity_2m}% · UV ${Math.round(uv)} · Khả năng mưa ${rain}%</small></span></div>
        <p class="weather-tip">${ic("paw")} ${tip}</p>`;
      box.hidden = false;
    } catch {
      /* Không có thời tiết thì ẩn khung, không ảnh hưởng trang */
    }
  }

  // Âm báo ngắn cho trang Quản trị khi có lịch mới
  function ding() {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.5);
      o.connect(g).connect(a.destination);
      o.start();
      o.stop(a.currentTime + 0.5);
    } catch {}
  }

  // ---------- Cẩm nang (data/articles.json) ----------
  let articlesCache = null;
  async function getArticles() {
    if (!articlesCache) {
      const res = await fetch("data/articles.json?v=20261129o");
      if (!res.ok) throw new Error("Không tải được bài viết.");
      articlesCache = (await res.json()).sort((a, b) => b.date.localeCompare(a.date));
    }
    return articlesCache;
  }
  const articleCard = (a) => `
    <a class="svc-card article-card" href="bai-viet.html?slug=${encodeURIComponent(a.slug)}">
      <div class="svc-media"><img src="${esc(a.image)}" alt="" loading="lazy"><span class="svc-tag">${esc(a.category)}</span></div>
      <div class="svc-body">
        <span class="muted" style="font-size:.85rem">${dateVN(a.date)}</span>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.excerpt)}</p>
        <div class="svc-foot"><span class="link-arrow">Đọc tiếp ${ic("arrow")}</span></div>
      </div>
    </a>`;

  async function initNews() {
    const list = await getArticles();
    const cats = ["Tất cả", ...new Set(list.map((a) => a.category))];
    const filters = $("#article-filters");
    const box = $("#article-list");
    const render = (cat) => {
      box.innerHTML = list.filter((a) => cat === "Tất cả" || a.category === cat).map(articleCard).join("");
      filters.innerHTML = cats
        .map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`)
        .join("");
    };
    filters.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-cat]");
      if (b) render(b.dataset.cat);
    });
    const wanted = new URLSearchParams(location.search).get("chu-de");
    render(cats.includes(wanted) ? wanted : "Tất cả");
  }

  async function initArticle() {
    const slug = new URLSearchParams(location.search).get("slug");
    const list = await getArticles();
    const a = list.find((x) => x.slug === slug);
    const box = $("#article");
    if (!a) {
      $("#crumb").textContent = "Không tìm thấy";
      box.innerHTML = `<div class="panel empty"><img src="assets/img/logo-mark.svg" alt=""><h2>Không tìm thấy bài viết</h2><a class="btn" href="cam-nang.html">Xem cẩm nang</a></div>`;
      return;
    }
    document.title = `${a.title} | Momo Pet Hotel & Spa`;
    $("#crumb").textContent = a.title;
    // Nội dung bài viết do Momo soạn trong data/articles.json (không phải nội dung khách nhập)
    box.innerHTML = `
      <span class="chip">${esc(a.category)}</span>
      <h1>${esc(a.title)}</h1>
      <p class="muted">${dateVN(a.date)} · Momo Pet Hotel &amp; Spa</p>
      <img class="photo wide" src="${esc(a.image)}" alt="" style="margin:18px 0 26px">
      <div class="article-body">${a.content.map((c) => (c.startsWith("<") ? c : `<p>${c}</p>`)).join("")}</div>
      <p class="muted article-note">Bài viết mang tính tham khảo chung. Khi bé có dấu hiệu bất thường, hãy đưa bé đến bác sĩ thú y.</p>`;
    $("#related").innerHTML = list
      .filter((x) => x.slug !== a.slug)
      .slice(0, 3)
      .map((x) => `<a class="related-item" href="bai-viet.html?slug=${encodeURIComponent(x.slug)}"><img src="${esc(x.image)}" alt=""><span>${esc(x.title)}</span></a>`)
      .join("");
  }

  // ---------- Trang chủ ----------
  async function initHome() {
    initWeather();
    const services = await DB.getServices();
    $("#featured-services").innerHTML = services.filter((s) => s.is_featured).slice(0, 4).map(serviceCard).join("");
    const latest = $("#latest-articles");
    if (latest) getArticles().then((l) => (latest.innerHTML = l.slice(0, 3).map(articleCard).join(""))).catch(() => (latest.innerHTML = ""));
  }

  // ---------- Về chúng tôi: bảng giá ----------
  async function initAbout() {
    const services = await DB.getServices();
    $("#price-table").innerHTML = services
      .map(
        (s) => `<tr>
          <td><a href="service.html?id=${Number(s.id)}">${esc(s.name)}</a></td>
          <td><span class="chip">${esc(s.category)}</span></td>
          <td>${esc(s.duration)}</td>
          <td class="num"><span class="price">${money(s.price)}</span> <small class="muted">/ ${esc(s.unit)}</small></td>
        </tr>`
      )
      .join("");
  }

  // ---------- Danh sách dịch vụ ----------
  async function initServices() {
    const services = await DB.getServices();
    const categories = ["Tất cả", ...new Set(services.map((s) => s.category))];
    const filters = $("#filters");
    const list = $("#service-list");

    function render(category) {
      const shown = category === "Tất cả" ? services : services.filter((s) => s.category === category);
      list.innerHTML = shown.map(serviceCard).join("");
      filters.innerHTML = categories
        .map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === category}">${esc(c)}</button>`)
        .join("");
    }

    filters.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-cat]");
      if (btn) render(btn.dataset.cat);
    });
    const wanted = new URLSearchParams(location.search).get("nhom");
    render(categories.includes(wanted) ? wanted : "Tất cả");

    const wt = $("#weight-table");
    if (wt) {
      wt.innerHTML = services
        .map(
          (s) => `<tr>
            <td><a href="service.html?id=${Number(s.id)}">${esc(s.name)}</a> <span class="chip">${esc(s.category)}</span></td>
            ${WEIGHT_TIERS.map((k) => `<td class="num"><span class="price">${money(roundK(s.price * k))}</span> <small class="muted">/ ${esc(s.unit)}</small></td>`).join("")}
          </tr>`
        )
        .join("");
    }
  }

  // ---------- Chi tiết dịch vụ + đặt lịch + đánh giá ----------
  async function initService() {
    const id = new URLSearchParams(location.search).get("id");
    const service = id ? await DB.getService(id) : null;
    const detail = $("#service-detail");

    if (!service) {
      $("#crumb").textContent = "Không tìm thấy";
      detail.innerHTML = `<div class="panel empty"><img src="assets/img/logo-mark.svg" alt=""><h2>Không tìm thấy dịch vụ</h2><p class="muted">Gói dịch vụ này không tồn tại hoặc đã ngừng.</p><a class="btn" href="services.html">Xem tất cả dịch vụ</a></div>`;
      return;
    }

    document.title = `${service.name} | Momo Pet Hotel & Spa`;
    $("#crumb").textContent = service.name;
    const includes = String(service.includes || "").split("|").filter(Boolean);
    detail.innerHTML = `
      <div class="detail">
        <div class="detail-media"><img src="${esc(service.image_url)}" alt="${esc(service.name)}"></div>
        <div class="detail-info">
          <span class="chip">${esc(service.category)}</span>
          <h1>${esc(service.name)}</h1>
          <p class="muted">${esc(service.description)}</p>
          <div class="price-box">
            <span class="price">${money(service.price)} <small>/ ${esc(service.unit)}</small></span>
            <span class="meta"><span>${ic("clock")} ${esc(service.duration)}</span></span>
          </div>
          <h3>Gói bao gồm</h3>
          <ul class="checklist">${includes.map((i) => `<li>${ic("check")} ${esc(i)}</li>`).join("")}</ul>
          <div class="detail-actions">
            <a href="#dat-lich" class="btn">${ic("calendar")} Đặt lịch gói này</a>
            <a href="${ZALO_URL}" target="_blank" rel="noopener" class="btn btn-zalo">${ic("zalo")} Tư vấn qua Zalo</a>
          </div>
          <div class="assure">
            <span>${ic("shield")} Kiểm tra sức khỏe trước dịch vụ</span>
            <span>${ic("camera")} Gửi ảnh trước và sau</span>
            <span>${ic("calendar")} Đổi lịch miễn phí</span>
          </div>
        </div>
      </div>`;

    $("#booking-section").hidden = false;
    showDbNotice();

    const isAdmin = await DB.isAdmin();
    if (isAdmin) {
      const bookPanel = $("#dat-lich");
      bookPanel.querySelector("form").remove();
      bookPanel.querySelector("p.muted").outerHTML = `
        <div class="notice">${ic("shield")} Bạn đang đăng nhập bằng <strong>tài khoản quản trị</strong>. Form này dành cho khách tự đặt lịch.</div>
        <p class="muted">Khách gọi hotline hoặc đến tiệm? Hãy tạo lịch hộ khách trong trang Quản trị.</p>
        <a class="btn btn-brand" href="admin.html#tao-lich">${ic("calendar")} Tạo lịch hẹn cho khách</a>`;
      const rf = $("#review-form");
      rf.outerHTML = `<p class="notice" style="margin-top:20px">${ic("shield")} Tài khoản quản trị không viết đánh giá. Bạn có thể xóa đánh giá không phù hợp trong trang <a href="admin.html">Quản trị</a>.</p>`;
    }

    // Form đặt lịch (INSERT bookings)
    const form = $("#booking-form");
    if (form) {
    const cap = (await DB.hasSession()) ? { token: () => null, reset() {} } : mountCaptcha(form);
    const getPickup = setupPickup(form);
    const kind = svcKind(service);
    if (kind === "slot") {
      $("#f-time").classList.add("full");
    } else {
      // Khách sạn / trông giữ: chọn khoảng ngày, chế độ ăn, thuốc
      $("#f-end").hidden = false;
      $("#f-diet").hidden = false;
      $("#f-med").hidden = false;
      form.end_date.required = true;
      $("#date-label").textContent = kind === "stay" ? "Ngày nhận bé" : "Từ ngày";
      $("#end-label").textContent = kind === "stay" ? "Ngày trả bé" : "Đến ngày";
      $("#time-label").textContent = kind === "stay" ? "Giờ nhận bé" : "Giờ gửi bé (mỗi ngày)";
    }
    const minEnd = () => (kind === "stay" ? addDays(form.booking_date.value, 1) : form.booking_date.value);
    const syncEnd = () => {
      if (kind === "slot") return;
      form.end_date.min = minEnd();
      form.end_date.max = addDays(form.booking_date.value, 30);
      if (!form.end_date.value || form.end_date.value < form.end_date.min) form.end_date.value = form.end_date.min;
    };
    const showEstimate = () => {
      const box = $("#price-estimate");
      const kg = Number(form.pet_weight.value);
      const e = estimateBooking(service, kg, form.booking_date.value, kind === "slot" ? null : form.end_date.value);
      if (kind !== "slot" && e.qty < 1) return (box.hidden = true);
      const kText = e.k > 1 ? ` × ${String(e.k).replace(".", ",")} (bé ${kg} kg)` : kg ? ` (bé ${kg} kg)` : " (giá cho bé dưới 10 kg)";
      const qText = kind === "slot" ? "" : `${e.qty} ${qtyUnit(kind)} × `;
      box.innerHTML = `<span>Tạm tính: ${qText}${money(service.price)}${kText}${e.discount ? ` = ${money(e.base)} · Giảm 10% lưu trú từ 5 đêm: −${money(e.discount)}` : ""}</span><strong>${money(e.total)}</strong><small class="muted">Chưa gồm phí đưa đón. Lễ tân xác nhận giá cuối cùng khi gọi lại.</small>`;
      box.hidden = false;
    };
    form.booking_date.addEventListener("change", () => {
      syncEnd();
      showEstimate();
    });
    form.end_date.addEventListener("change", showEstimate);
    form.pet_weight.addEventListener("input", showEstimate);
    form.booking_date.min = todayISO();
    form.booking_date.value = todayISO();
    form.booking_time.innerHTML = timeOptions("09:00");
    syncEnd();
    showEstimate();
    DB.getProfile()
      .then((pr) => {
        if (!pr) return;
        if (pr.full_name && !form.owner_name.value) form.owner_name.value = pr.full_name;
        if (pr.phone && !form.phone.value) form.phone.value = pr.phone;
      })
      .catch(() => {});

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (form.booking_date.value < todayISO()) return toast("Ngày hẹn không được ở trong quá khứ.", true);
      if (isPastSlot(form.booking_date.value, form.booking_time.value)) return toast("Giờ hẹn hôm nay đã qua. Vui lòng chọn giờ muộn hơn hoặc ngày khác.", true);
      if (kind !== "slot") {
        const n = stayCount(kind, form.booking_date.value, form.end_date.value);
        if (n < 1) return toast(kind === "stay" ? "Ngày trả bé phải sau ngày nhận bé ít nhất 1 đêm." : "Ngày kết thúc không được trước ngày bắt đầu.", true);
        if (daysBetween(form.booking_date.value, form.end_date.value) > 30) return toast("Mỗi lịch lưu trú tối đa 30 ngày. Gửi lâu hơn vui lòng nhắn Zalo.", true);
      }
      let pickup = null;
      let captchaToken = null;
      try {
        pickup = await getPickup();
        captchaToken = (await DB.hasSession()) ? null : cap.token();
      } catch (err) {
        return toast(err.message, true);
      }
      const noteParts = [form.note.value.trim()];
      if (pickup) noteParts.push(`Đưa đón: ${pickup.address}${pickup.label && pickup.label !== pickup.address ? ` (${pickup.label})` : ""}, ~${pickup.km.toFixed(1)} km, phí ${pickup.fee ? money(pickup.fee) : "miễn phí"}/chiều`);
      const booking = {
        service_id: service.id,
        owner_name: form.owner_name.value.trim(),
        phone: form.phone.value.trim(),
        pet_name: form.pet_name.value.trim(),
        pet_type: form.pet_type.value,
        pet_weight: Number(form.pet_weight.value),
        booking_date: form.booking_date.value,
        booking_time: form.booking_time.value,
        note: noteParts.filter(Boolean).join(" | ").slice(0, 300) || null,
      };
      if (kind !== "slot") {
        booking.end_date = form.end_date.value;
        booking.diet = form.diet.value || null;
        booking.medication = form.medication.value.trim() || null;
      }
      const est = estimateBooking(service, booking.pet_weight, booking.booking_date, booking.end_date);
      try {
        const saved = await withButton(form.querySelector("button[type=submit]"), "Đang đặt lịch…", () => DB.createBooking(booking, captchaToken));
        toast(`Đã đặt lịch cho bé ${booking.pet_name} lúc ${booking.booking_time} ngày ${dateVN(booking.booking_date)}.`);
        const auth = await DB.getAuth();
        const done = $("#booking-done");
        done.innerHTML = `
          <h3>${ic("check")} Đã nhận lịch hẹn của bé ${esc(booking.pet_name)}</h3>
          <p>${esc(service.name)} · ${kind === "slot" ? `${booking.booking_time} ngày ${dateVN(booking.booking_date)}` : `${rangeText(booking, service)}, nhận bé lúc ${booking.booking_time}`} · Tạm tính <strong>${money(est.total)}</strong>${pickup ? ` · Đưa đón ${pickup.fee ? money(pickup.fee) : "miễn phí"}/chiều` : ""}. Lễ tân sẽ xác nhận qua Zalo trong 30 phút.</p>
          <p class="muted">Thêm lịch hẹn vào điện thoại để không quên:</p>
          ${calendarLinks({ ...booking, id: saved && saved.id }, service.name)}
          ${auth.loggedIn ? "" : `<p class="muted" style="margin-top:14px"><a href="register.html">Tạo tài khoản</a> để xem lịch trên mọi thiết bị và viết đánh giá sau khi dùng dịch vụ.</p>`}`;
        done.hidden = false;
        done.scrollIntoView({ behavior: "smooth", block: "nearest" });
        form.pet_name.value = "";
        form.pet_weight.value = "";
        form.note.value = "";
        if (kind !== "slot") form.medication.value = "";
        showEstimate();
        refreshBookingCount();
      } catch (err) {
        toast(err.message, true);
      }
      cap.reset();
    });

    }

    // Đánh giá (SELECT + INSERT reviews)
    const reviewList = $("#review-list");
    async function loadReviews() {
      try {
        const reviews = await DB.getReviews(service.id);
        reviewList.innerHTML = reviews.length
          ? reviews
              .map(
                (r) => `<div class="review">
                  <div class="review-head"><strong>${esc(r.author_name)}</strong>${r.booking_id ? `<span class="verified">${ic("check")} Đã sử dụng dịch vụ</span>` : ""}<span class="star-text" aria-label="${Number(r.rating)} trên 5 sao">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span></div>
                  <p>${esc(r.comment)}</p>
                  ${r.photo_url ? `<a href="${esc(r.photo_url)}" target="_blank" rel="noopener"><img class="review-photo" src="${esc(r.photo_url)}" alt="Ảnh bé của ${esc(r.author_name)}" loading="lazy"></a>` : ""}
                </div>`
              )
              .join("")
          : `<p class="muted">Chưa có đánh giá nào cho gói này.</p>`;
      } catch (err) {
        reviewList.innerHTML = `<p class="notice error">${esc(err.message)}</p>`;
      }
    }
    loadReviews();

    // Chỉ khách có lịch hẹn "Hoàn thành" của gói này mới thấy form (database cũng kiểm tra lại).
    const reviewForm = $("#review-form");
    const gate = $("#review-gate");
    async function setupReviewForm() {
      if (!reviewForm || !gate) return;
      reviewForm.hidden = true;
      const auth = await DB.getAuth();
      if (!auth.loggedIn) {
        gate.innerHTML = `<p class="notice" style="margin-top:20px">${ic("lock")} Đánh giá dành cho khách đã sử dụng dịch vụ. <a href="login.html">Đăng nhập</a> để đánh giá sau khi Momo hoàn thành dịch vụ cho bé.</p>`;
        return;
      }
      const list = await DB.getReviewableBookings(service.id);
      if (!list.length) {
        gate.innerHTML = `<p class="muted" style="margin-top:20px">${ic("star")} Bạn có thể đánh giá gói này sau khi Momo hoàn thành dịch vụ cho bé (lịch hẹn ở trạng thái "Hoàn thành").</p>`;
        return;
      }
      const want = Number(new URLSearchParams(location.search).get("review"));
      reviewForm.booking_id.innerHTML = list
        .map((b) => `<option value="${Number(b.id)}"${b.id === want ? " selected" : ""}>Bé ${esc(b.pet_name)} · ${dateVN(b.booking_date)}</option>`)
        .join("");
      if (!reviewForm.author_name.value) {
        const pr = await DB.getProfile().catch(() => null);
        if (pr && pr.full_name) reviewForm.author_name.value = pr.full_name;
      }
      gate.innerHTML = "";
      reviewForm.hidden = false;
      if (want && location.hash === "#danh-gia") reviewForm.scrollIntoView({ behavior: "smooth" });
    }
    setupReviewForm().catch(() => {});

    if (reviewForm) {
      const preview = $("#photo-preview");
      reviewForm.photo.addEventListener("change", () => {
        const f = reviewForm.photo.files[0];
        preview.hidden = !f;
        if (f) preview.src = URL.createObjectURL(f);
      });
      reviewForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!reviewForm.reportValidity()) return;
        try {
          await withButton(reviewForm.querySelector("button[type=submit]"), "Đang gửi…", async () => {
            const file = reviewForm.photo.files[0];
            const photo_url = file ? await DB.uploadReviewPhoto(file) : null;
            await DB.addReview({
              service_id: service.id,
              booking_id: Number(reviewForm.booking_id.value),
              author_name: reviewForm.author_name.value.trim(),
              rating: Number(reviewForm.rating.value),
              comment: reviewForm.comment.value.trim(),
              photo_url,
            });
          });
          toast("Cảm ơn bạn đã đánh giá.");
          reviewForm.reset();
          preview.hidden = true;
          loadReviews();
          setupReviewForm();
        } catch (err) {
          toast(err.message, true);
        }
      });
    }
  }

  // ---------- Lịch hẹn của tôi: xem, sửa (UPDATE), hủy (DELETE) ----------
  async function initBookings() {
    showDbNotice();
    DB.getAuth().then(async (auth) => {
      const el = $("#db-notice");
      if (!el || !DB.isConfigured()) return;
      if (!auth.loggedIn) {
        el.hidden = false;
        el.innerHTML = 'Bạn đang dùng phiên khách nên lịch hẹn chỉ hiện trên trình duyệt này. <a href="login.html">Đăng nhập</a> hoặc <a href="register.html">tạo tài khoản</a> để xem lịch trên mọi thiết bị.';
      } else if (await DB.isAdmin()) {
        el.hidden = false;
        el.innerHTML = `${ic("shield")} Đây là trang lịch hẹn của khách. Toàn bộ lịch hẹn của tiệm nằm trong <a href="admin.html">trang Quản trị</a>.`;
      }
    });
    const list = $("#booking-list");
    let canReview = new Set();

    const bookingCard = (b) => {
      const s = b.services || {};
      const time = String(b.booking_time).slice(0, 5);
      const past = b.booking_date < todayISO();
      return `
      <article class="booking" data-id="${Number(b.id)}">
        <div class="booking-top">
          <div class="booking-media"><img src="${esc(s.image_url)}" alt=""></div>
          <div>
            ${statusBadge(b.status)}${past ? ' <span class="status past">Đã qua ngày</span>' : ""}
            <h3><a href="service.html?id=${Number(s.id)}">${esc(s.name)}</a></h3>
            <span class="muted">${esc(b.owner_name)} · ${esc(b.phone)} · ${money(s.price || 0)} / ${esc(s.unit)}</span>
          </div>
        </div>
        <div class="booking-info">
          <div><span>${b.end_date ? "Thời gian lưu trú" : "Ngày hẹn"}</span><strong>${rangeText(b, s)}</strong></div>
          <div><span>${b.end_date ? "Giờ nhận bé" : "Giờ hẹn"}</span><strong>${time}</strong></div>
          <div><span>Thú cưng</span><strong>${esc(b.pet_name)} (${esc(b.pet_type)})</strong></div>
          <div><span>Cân nặng</span><strong>${Number(b.pet_weight)} kg</strong></div>
        </div>
        ${b.diet || b.medication ? `<p class="muted">${b.diet ? `Chế độ ăn: ${esc(b.diet)}` : ""}${b.diet && b.medication ? " · " : ""}${b.medication ? `Thuốc: ${esc(b.medication)}` : ""}</p>` : ""}
        ${b.note ? `<p class="muted">Ghi chú: ${esc(b.note)}</p>` : ""}
        <p class="muted">Tạm tính: <strong>${money(estimateBooking(s, b.pet_weight, b.booking_date, b.end_date).total)}</strong></p>
        <div class="booking-actions">
          ${
            b.status === "cancelled"
              ? `<span class="muted">Lịch đã hủy. Cần đặt lại? <a href="service.html?id=${Number(s.id)}#dat-lich">Đặt lịch mới</a></span>`
              : b.status !== "done" && (b.end_date || b.booking_date) < todayISO()
              ? `<span class="muted">Lịch đã qua ngày. Cần hỗ trợ, vui lòng nhắn <a href="${ZALO_URL}" target="_blank" rel="noopener">Zalo</a>.</span>`
              : b.status === "done"
              ? canReview.has(b.id)
                ? `<a class="btn btn-small btn-brand" href="service.html?id=${Number(s.id)}&review=${Number(b.id)}#danh-gia">${ic("star")} Đánh giá dịch vụ</a>`
                : `<span class="muted">${ic("check")} Đã hoàn thành, cảm ơn bạn</span>`
              : `<button type="button" class="btn btn-small btn-outline" data-action="edit">Sửa lịch</button>
          <button type="button" class="btn btn-small btn-danger" data-action="delete">Hủy lịch</button>
          ${b.status !== "cancelled" && !past ? calendarLinks(b, s.name || "Dịch vụ") : ""}`
          }
        </div>
        <form hidden novalidate>
          ${b.status === "confirmed" ? `<p class="notice" style="margin:0 0 12px">Lịch đã được xác nhận. Nếu đổi ngày hoặc giờ, lịch sẽ quay về "Chờ xác nhận" để lễ tân xác nhận lại.</p>` : ""}
          <div class="form-grid">
            <div class="field"><label>${b.end_date ? "Ngày nhận bé" : "Ngày hẹn"}<input type="date" name="booking_date" required min="${todayISO()}" value="${esc(b.booking_date)}"></label></div>
            ${b.end_date ? `<div class="field"><label>Ngày trả bé<input type="date" name="end_date" required min="${todayISO()}" value="${esc(b.end_date)}"></label></div>` : ""}
            <div class="field"><label>Giờ hẹn<select name="booking_time" required>${timeOptions(time)}</select></label></div>
            <div class="field"><label>Cân nặng (kg)<input type="number" name="pet_weight" required min="0.1" max="99" step="0.1" value="${Number(b.pet_weight)}"></label></div>
            <div class="field"><label>Ghi chú<input name="note" maxlength="300" value="${esc(b.note)}"></label></div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-small btn-brand">Lưu thay đổi</button>
            <button type="button" class="btn btn-small btn-outline" data-action="cancel-edit">Đóng</button>
          </div>
        </form>
      </article>`;
    };

    async function load() {
      if (await DB.isAdmin()) {
        list.innerHTML = `<div class="panel empty"><img src="assets/img/logo-mark.svg" alt=""><h2>Bạn đang dùng tài khoản quản trị</h2><p class="muted">Tài khoản quản trị không có lịch hẹn cá nhân. Lịch đặt hộ khách và toàn bộ lịch của tiệm được quản lý trong trang Quản trị.</p><a class="btn btn-brand" href="admin.html">${ic("shield")} Vào trang Quản trị</a></div>`;
        return;
      }
      try {
        const [bookings, reviewable] = await Promise.all([DB.getMyBookings(), DB.getReviewableBookings().catch(() => [])]);
        canReview = new Set(reviewable.map((b) => b.id));
        list.innerHTML = bookings.length
          ? bookings.map(bookingCard).join("")
          : `<div class="panel empty">
               <img src="assets/img/logo-mark.svg" alt="">
               <h2>Bạn chưa có lịch hẹn nào</h2>
               <p class="muted">Chọn một gói dịch vụ để đặt lịch cho bé.</p>
               <a class="btn" href="services.html">Xem dịch vụ</a>
             </div>`;
      } catch (err) {
        list.innerHTML = `<p class="notice error">${esc(err.message)}</p>`;
      }
      refreshBookingCount();
    }

    list.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const card = btn.closest(".booking");
      const form = card.querySelector("form");
      const action = btn.dataset.action;

      if (action === "edit") form.hidden = !form.hidden;
      if (action === "cancel-edit") form.hidden = true;
      if (action === "delete") {
        if (!confirm("Hủy lịch hẹn này? Thao tác không thể hoàn tác.")) return;
        try {
          await withButton(btn, "Đang hủy…", () => DB.deleteBooking(card.dataset.id));
          toast("Đã hủy lịch hẹn.");
          load();
        } catch (err) {
          toast(err.message, true);
        }
      }
    });

    list.addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.reportValidity()) return;
      if (form.booking_date.value < todayISO()) return toast("Ngày hẹn không được ở trong quá khứ.", true);
      if (isPastSlot(form.booking_date.value, form.booking_time.value)) return toast("Giờ hẹn hôm nay đã qua, vui lòng chọn giờ khác.", true);
      const changes = {
        booking_date: form.booking_date.value,
        booking_time: form.booking_time.value,
        pet_weight: Number(form.pet_weight.value),
        note: form.note.value.trim() || null,
      };
      if (form.end_date) {
        const gap = daysBetween(changes.booking_date, form.end_date.value);
        if (gap < 0) return toast("Ngày trả bé không được trước ngày nhận bé.", true);
        if (gap > 30) return toast("Mỗi lịch lưu trú tối đa 30 ngày.", true);
        changes.end_date = form.end_date.value;
      }
      try {
        await withButton(form.querySelector("button[type=submit]"), "Đang lưu…", () =>
          DB.updateBooking(form.closest(".booking").dataset.id, changes)
        );
        const updated = await DB.getMyBookings().then((l) => l.find((x) => String(x.id) === form.closest(".booking").dataset.id)).catch(() => null);
        toast(updated && updated.status === "pending" ? "Đã cập nhật. Lịch đang chờ lễ tân xác nhận lại." : "Đã cập nhật lịch hẹn.");
        load();
      } catch (err) {
        toast(err.message, true);
      }
    });

    load();
  }

  // ---------- Đăng nhập ----------
  async function initLogin() {
    showDbNotice();
    if (wantsAdmin()) authNotice(`${ic("shield")} Đăng nhập bằng tài khoản quản trị viên để vào trang Quản trị.`);
    if ((await DB.getAuth()).loggedIn) return afterLogin();
    const f = $("#login-form");
    const cap = mountCaptcha(f);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      try {
        await withButton(f.querySelector('button[type="submit"]'), "Đang đăng nhập…", () =>
          DB.signIn(f.email.value.trim(), f.password.value, cap.token())
        );
        if (wantsAdmin() && !(await DB.isAdmin())) toast("Tài khoản này không có quyền quản trị.", true);
        await afterLogin();
      } catch (err) {
        authNotice(esc(err.message), true);
        cap.reset();
      }
    });
  }

  // ---------- Đăng ký ----------
  async function initRegister() {
    showDbNotice();
    const f = $("#register-form");
    const current = await DB.getAuth();
    if (current.loggedIn) {
      // Đang đăng nhập (khách hoặc admin): báo rõ thay vì tự chuyển trang
      const admin = await DB.isAdmin();
      f.hidden = true;
      authNotice(
        `Bạn đang đăng nhập bằng ${admin ? "<strong>tài khoản quản trị</strong>" : "tài khoản <strong>" + esc(current.email) + "</strong>"}. Đăng xuất để tạo tài khoản khách mới.<br><button type="button" class="btn btn-small btn-outline" id="reg-logout" style="margin-top:10px">${ic("logout")} Đăng xuất</button> <a class="btn btn-small" href="${admin ? "admin.html" : "account.html"}" style="margin-top:10px">${admin ? "Về trang Quản trị" : "Về tài khoản"}</a>`
      );
      $("#reg-logout").addEventListener("click", async () => {
        await DB.signOut();
        location.reload();
      });
      return;
    }
    const cap = mountCaptcha(f);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      if (f.password.value !== f.password2.value) return authNotice("Hai mật khẩu không khớp.", true);
      try {
        await withButton(f.querySelector('button[type="submit"]'), "Đang tạo tài khoản…", () =>
          DB.signUp({
            email: f.email.value.trim(),
            password: f.password.value,
            full_name: f.full_name.value.trim(),
            phone: f.phone.value.trim(),
            captchaToken: cap.token(),
          })
        );
        toast("Tạo tài khoản thành công.");
        location.replace("account.html");
      } catch (err) {
        authNotice(esc(err.message), true);
        cap.reset();
      }
    });
  }

  // ---------- Quên mật khẩu: gửi email ----------
  async function initForgot() {
    showDbNotice();
    const f = $("#forgot-form");
    const cap = mountCaptcha(f);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      const email = f.email.value.trim();
      try {
        await withButton(f.querySelector('button[type="submit"]'), "Đang gửi…", () => DB.sendPasswordReset(email, cap.token()));
        authNotice("");
        f.hidden = true;
        $("#forgot-email").textContent = email;
        $("#forgot-done").hidden = false;
      } catch (err) {
        authNotice(esc(err.message), true);
        cap.reset();
      }
    });
  }

  // ---------- Đặt lại mật khẩu (mở từ liên kết trong email) ----------
  async function initReset() {
    showDbNotice();
    const hash = new URLSearchParams(location.hash.slice(1));
    const query = new URLSearchParams(location.search);
    const linkError = hash.get("error") || query.get("error");
    const auth = await DB.getAuth();
    $("#reset-loading").hidden = true;
    if (linkError || !auth.loggedIn) {
      $("#reset-invalid").hidden = false;
      return;
    }
    history.replaceState(null, "", location.pathname);
    const f = $("#reset-form");
    f.hidden = false;
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      if (f.password.value !== f.password2.value) return authNotice("Hai mật khẩu không khớp.", true);
      try {
        await withButton(f.querySelector('button[type="submit"]'), "Đang lưu…", () => DB.changePassword(f.password.value));
        toast("Đã đặt mật khẩu mới.");
        setTimeout(afterLogin, 800);
      } catch (err) {
        authNotice(esc(err.message), true);
      }
    });
  }

  // ---------- Tài khoản: hồ sơ, đổi mật khẩu, đăng xuất ----------
  async function initAccount() {
    showDbNotice();
    const root = $("#account-root");
    if (!DB.isConfigured()) {
      root.innerHTML = "";
      return;
    }

    async function render() {
      const auth = await DB.getAuth();
      if (!auth.loggedIn) {
        location.replace("login.html");
        return;
      }
      const [profile, count, admin] = await Promise.all([
        DB.getProfile().catch(() => null),
        DB.countMyBookings(),
        DB.isAdmin(),
      ]);
      renderMember(auth, profile || {}, count, admin);
    }

    function renderMember(auth, profile, count, admin) {
      const name = profile.full_name || auth.email.split("@")[0];
      root.innerHTML = `
        <div class="split top">
          <div class="panel">
            <div class="account-hello">
              <span class="avatar">${esc(name.charAt(0).toUpperCase())}</span>
              <div><h2 style="margin:0">Xin chào, ${esc(name)}</h2><span class="muted">${esc(auth.email)}</span></div>
            </div>
            <form id="profile-form" novalidate>
              <h3>Thông tin tài khoản</h3>
              <div class="form-grid">
                <div class="field"><label for="pf-name">Họ và tên</label><input id="pf-name" name="full_name" required maxlength="60" value="${esc(profile.full_name)}"></div>
                <div class="field"><label for="pf-phone">Số điện thoại</label><input id="pf-phone" name="phone" type="tel" required pattern="[0-9+ ]{8,15}" maxlength="15" value="${esc(profile.phone)}"></div>
                <div class="field full"><label for="pf-email">Email</label><input id="pf-email" value="${esc(auth.email)}" disabled></div>
              </div>
              <div class="form-actions"><button type="submit" class="btn btn-brand">Lưu thông tin</button></div>
            </form>
            <form id="password-form" novalidate style="margin-top:28px;padding-top:24px;border-top:1px solid var(--line)">
              <h3>Đổi mật khẩu</h3>
              <div class="form-grid">
                ${pwField("pw-new", "password", "Mật khẩu mới", "new-password")}
                ${pwField("pw-again", "again", "Nhập lại", "new-password")}
              </div>
              <div class="form-actions"><button type="submit" class="btn btn-outline">Đổi mật khẩu</button></div>
            </form>
          </div>
          <div class="account-side">
            ${
              admin
                ? `<div class="info-card"><span class="ico">${ic("shield")}</span><h3>Tài khoản quản trị viên</h3><p>Quản lý lịch hẹn, bảng giá và đánh giá của khách.</p><p style="margin-top:16px"><a class="btn btn-brand" href="admin.html">${ic("shield")} Vào trang quản trị</a></p></div>`
                : `<div class="info-card"><span class="ico">${ic("calendar")}</span><h3>Lịch hẹn của tôi</h3><p>Bạn có ${count} lịch hẹn.</p><p style="margin-top:12px"><a class="link-arrow" href="bookings.html">Xem và quản lý ${ic("arrow")}</a></p></div>
            <div class="info-card"><span class="ico">${ic("paw")}</span><h3>Đặt lịch mới</h3><p>Tên và số điện thoại sẽ được điền sẵn khi bạn đặt lịch.</p><p style="margin-top:12px"><a class="link-arrow" href="services.html">Chọn dịch vụ ${ic("arrow")}</a></p></div>`
            }
            <button type="button" class="btn btn-outline" id="logout-btn">${ic("logout")} Đăng xuất</button>
          </div>
        </div>`;

      const pf = $("#profile-form");
      pf.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!pf.reportValidity()) return;
        try {
          await withButton(pf.querySelector("button"), "Đang lưu…", () =>
            DB.saveProfile({ full_name: pf.full_name.value.trim(), phone: pf.phone.value.trim() })
          );
          toast("Đã cập nhật thông tin tài khoản.");
          refreshAccountLink();
        } catch (err) {
          toast(err.message, true);
        }
      });

      const pw = $("#password-form");
      pw.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!pw.reportValidity()) return;
        if (pw.password.value !== pw.again.value) return toast("Hai mật khẩu không khớp.", true);
        try {
          await withButton(pw.querySelector("button"), "Đang đổi…", () => DB.changePassword(pw.password.value));
          toast("Đã đổi mật khẩu.");
          pw.reset();
        } catch (err) {
          toast(err.message, true);
        }
      });

      $("#logout-btn").addEventListener("click", async () => {
        await DB.signOut();
        toast("Đã đăng xuất.");
        location.href = "login.html";
      });
    }

    render().catch((err) => (root.innerHTML = `<p class="notice error">${esc(err.message)}</p>`));
  }

  // ---------- Quản trị: lịch hẹn, dịch vụ, đánh giá ----------
  async function initAdmin() {
    showDbNotice();
    const root = $("#admin-root");
    if (!DB.isConfigured()) {
      root.innerHTML = "";
      return;
    }

    async function render() {
      const auth = await DB.getAuth();
      if (!auth.loggedIn) {
        location.replace("login.html?next=admin");
        return;
      }
      if (!(await DB.isAdmin())) {
        root.innerHTML = `<div class="panel empty"><img src="assets/img/logo-mark.svg" alt=""><h2>Không có quyền truy cập</h2>
          <p class="muted">Tài khoản ${esc(auth.email)} không phải quản trị viên.</p>
          <button type="button" class="btn btn-outline" id="admin-logout">${ic("logout")} Đăng xuất</button></div>`;
        $("#admin-logout").addEventListener("click", async () => { await DB.signOut(); location.href = "login.html"; });
        return;
      }
      renderDashboard(auth);
    }

    async function renderDashboard(auth) {
      let tab = "bookings";
      let bookings = [];
      let services = [];
      let reviews = [];

      root.innerHTML = `
        <div class="admin-bar">
          <span class="admin-role" title="${esc(auth.email)}">${ic("shield")} <strong>Quản trị viên</strong></span>
          <button type="button" class="btn btn-small btn-outline" id="admin-logout">${ic("logout")} Đăng xuất</button>
        </div>
        <div class="admin-stats" id="admin-stats"></div>
        <div class="tabs" role="tablist">
          <button type="button" role="tab" data-tab="bookings" aria-selected="true">Lịch hẹn</button>
          <button type="button" role="tab" data-tab="services" aria-selected="false">Dịch vụ &amp; giá</button>
          <button type="button" role="tab" data-tab="reviews" aria-selected="false">Đánh giá</button>
          <button type="button" role="tab" data-tab="customers" aria-selected="false">${ic("users")} Khách hàng</button>
          <button type="button" role="tab" data-tab="create" aria-selected="false">${ic("calendar")} Tạo lịch hẹn</button>
        </div>
        <div id="admin-panel"><p class="loading">Đang tải dữ liệu…</p></div>`;

      $("#admin-logout").addEventListener("click", async () => {
        await DB.signOut();
        location.href = "login.html";
      });

      const panel = $("#admin-panel");

      function renderStats() {
        const today = todayISO();
        const active = bookings.filter((b) => b.status !== "cancelled");
        // Doanh thu dự kiến: giá × số đêm/ngày × hệ số cân nặng, trừ ưu đãi lưu trú từ 5 đêm
        const revenue = bookings
          .filter((b) => b.status === "confirmed" || b.status === "done")
          .reduce((sum, b) => sum + (b.services ? estimateBooking(b.services, b.pet_weight, b.booking_date, b.end_date).total : 0), 0);
        $("#admin-stats").innerHTML = `
          <div class="info-card"><strong>${bookings.length}</strong><span>Tổng lịch hẹn</span></div>
          <div class="info-card"><strong>${bookings.filter((b) => b.status === "pending").length}</strong><span>Chờ xác nhận</span></div>
          <div class="info-card"><strong>${active.filter((b) => b.booking_date === today || (b.end_date && b.booking_date <= today && today <= b.end_date)).length}</strong><span>Lịch hôm nay (gồm bé đang lưu trú)</span></div>
          <div class="info-card"><strong>${money(revenue)}</strong><span>Doanh thu dự kiến (đã xác nhận)</span></div>`;
      }

      function bookingsView() {
        panel.innerHTML = `
          <div class="toolbar">
            <select id="f-status"><option value="">Tất cả trạng thái</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
            <input id="f-search" type="search" placeholder="Tìm tên khách, số điện thoại, tên bé…">
          </div>
          <div class="table-wrap"><table class="admin-table">
            <thead><tr><th>Ngày giờ</th><th>Dịch vụ</th><th>Khách hàng</th><th>Thú cưng</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody id="bk-rows"></tbody>
          </table></div>`;
        const rows = $("#bk-rows");
        const draw = () => {
          const st = $("#f-status").value;
          const q = $("#f-search").value.trim().toLowerCase();
          const shown = bookings.filter(
            (b) =>
              (!st || b.status === st) &&
              (!q || [b.owner_name, b.phone, b.pet_name].join(" ").toLowerCase().includes(q))
          );
          rows.innerHTML = shown.length
            ? shown
                .map(
                  (b) => `<tr data-id="${Number(b.id)}">
                    <td><strong>${dateVN(b.booking_date)}${b.end_date ? ` → ${dateVN(b.end_date)}` : ""}</strong><span class="sub">${String(b.booking_time).slice(0, 5)}${b.end_date && b.services ? ` · ${stayCount(svcKind(b.services) === "stay" ? "stay" : "day", b.booking_date, b.end_date)} ${svcKind(b.services) === "stay" ? "đêm" : "ngày"}` : ""}</span></td>
                    <td>${esc(b.services && b.services.name)}<span class="sub">${money((b.services && b.services.price) || 0)}</span></td>
                    <td>${esc(b.owner_name)}<span class="sub">${esc(b.phone)}</span></td>
                    <td>${esc(b.pet_name)} (${esc(b.pet_type)})<span class="sub">${Number(b.pet_weight)} kg${b.note ? " · " + esc(b.note) : ""}</span></td>
                    <td><select data-act="status" aria-label="Trạng thái">${Object.entries(STATUS)
                      .map(([k, v]) => `<option value="${k}"${k === (b.status || "pending") ? " selected" : ""}>${v}</option>`)
                      .join("")}</select></td>
                    <td class="row-actions"><button type="button" class="icon-btn" data-act="edit" aria-label="Sửa lịch hẹn" title="Sửa lịch hẹn">${ic("calendar")}</button><button type="button" class="icon-btn" data-act="delete" aria-label="Xóa lịch hẹn" title="Xóa lịch hẹn">${ic("trash")}</button></td>
                  </tr>`
                )
                .join("")
            : `<tr><td colspan="6" class="loading">Không có lịch hẹn phù hợp.</td></tr>`;
        };
        // Sửa thông tin lịch hẹn ngay trong bảng
        function openEdit(tr) {
          rows.querySelectorAll("tr.edit-row").forEach((r) => r.remove());
          const b = bookings.find((x) => x.id === Number(tr.dataset.id));
          if (!b) return;
          const k = svcKind(b.services);
          const er = document.createElement("tr");
          er.className = "edit-row";
          er.innerHTML = `<td colspan="6"><form class="admin-edit" novalidate>
            <div class="form-grid">
              <div class="field"><label>${k === "slot" ? "Ngày hẹn" : "Ngày nhận bé"}<input type="date" name="booking_date" required value="${esc(b.booking_date)}"></label></div>
              ${k === "slot" ? "" : `<div class="field"><label>Ngày trả bé<input type="date" name="end_date" required value="${esc(b.end_date || b.booking_date)}"></label></div>`}
              <div class="field"><label>Giờ<select name="booking_time">${timeOptions(String(b.booking_time).slice(0, 5))}</select></label></div>
              <div class="field"><label>Tên khách<input name="owner_name" required maxlength="60" value="${esc(b.owner_name)}"></label></div>
              <div class="field"><label>Số điện thoại<input name="phone" required pattern="[0-9+ ]{8,15}" maxlength="15" value="${esc(b.phone)}"></label></div>
              <div class="field"><label>Tên thú cưng<input name="pet_name" required maxlength="40" value="${esc(b.pet_name)}"></label></div>
              <div class="field"><label>Cân nặng (kg)<input type="number" name="pet_weight" required min="0.1" max="99" step="0.1" value="${Number(b.pet_weight)}"></label></div>
              <div class="field full"><label>Ghi chú<input name="note" maxlength="300" value="${esc(b.note)}"></label></div>
            </div>
            <div class="form-actions"><button type="submit" class="btn btn-small btn-brand">Lưu thay đổi</button><button type="button" class="btn btn-small btn-outline" data-act="close">Đóng</button></div>
          </form></td>`;
          tr.after(er);
          const f = er.querySelector("form");
          f.querySelector('[data-act="close"]').addEventListener("click", () => er.remove());
          f.addEventListener("submit", async (ev) => {
            ev.preventDefault();
            if (!f.reportValidity()) return;
            const changes = {
              booking_date: f.booking_date.value,
              booking_time: f.booking_time.value,
              owner_name: f.owner_name.value.trim(),
              phone: f.phone.value.trim(),
              pet_name: f.pet_name.value.trim(),
              pet_weight: Number(f.pet_weight.value),
              note: f.note.value.trim() || null,
            };
            if (f.end_date) {
              const gap = daysBetween(changes.booking_date, f.end_date.value);
              if (gap < (k === "stay" ? 1 : 0) || gap > 30) return toast("Khoảng ngày lưu trú không hợp lệ (1–30 ngày).", true);
              changes.end_date = f.end_date.value;
            }
            try {
              const saved = await withButton(f.querySelector('button[type="submit"]'), "Đang lưu…", () => DB.adminUpdateBooking(b.id, changes));
              Object.assign(b, saved);
              renderStats();
              draw();
              toast(`Đã cập nhật lịch #${b.id}.`);
            } catch (err) {
              toast(err.message, true);
            }
          });
        }
        $("#f-status").addEventListener("change", draw);
        $("#f-search").addEventListener("input", draw);
        rows.addEventListener("change", async (e) => {
          const sel = e.target.closest('select[data-act="status"]');
          if (!sel) return;
          const id = Number(sel.closest("tr").dataset.id);
          try {
            await DB.adminSetStatus(id, sel.value);
            bookings.find((b) => b.id === id).status = sel.value;
            renderStats();
            toast(`Đã chuyển lịch #${id} sang "${STATUS[sel.value]}".`);
          } catch (err) {
            toast(err.message, true);
            draw();
          }
        });
        rows.addEventListener("click", async (e) => {
          const edit = e.target.closest('button[data-act="edit"]');
          if (edit) return openEdit(edit.closest("tr"));
          const btn = e.target.closest('button[data-act="delete"]');
          if (!btn) return;
          const id = Number(btn.closest("tr").dataset.id);
          if (!confirm(`Xóa vĩnh viễn lịch hẹn #${id}? Thao tác không thể hoàn tác.`)) return;
          try {
            await DB.adminDeleteBooking(id);
            bookings = bookings.filter((b) => b.id !== id);
            renderStats();
            draw();
            toast("Đã xóa lịch hẹn.");
          } catch (err) {
            toast(err.message, true);
          }
        });
        draw();
      }

      function servicesView() {
        panel.innerHTML = `
          <div class="table-wrap"><table class="admin-table">
            <thead><tr><th>Dịch vụ</th><th>Nhóm</th><th>Giá (đồng)</th><th>Nổi bật</th><th></th></tr></thead>
            <tbody id="sv-rows">${services
              .map(
                (s) => `<tr data-id="${Number(s.id)}">
                  <td><strong>${esc(s.name)}</strong><span class="sub">${esc(s.duration)} · / ${esc(s.unit)}</span></td>
                  <td><span class="chip">${esc(s.category)}</span></td>
                  <td><input type="number" min="0" step="1000" value="${Number(s.price)}" aria-label="Giá ${esc(s.name)}"></td>
                  <td><input type="checkbox"${s.is_featured ? " checked" : ""} aria-label="Hiện ở Trang chủ"></td>
                  <td><button type="button" class="btn btn-small btn-brand" data-act="save">Lưu</button></td>
                </tr>`
              )
              .join("")}</tbody>
          </table></div>
          <p class="hint">Dịch vụ "Nổi bật" hiện ở Trang chủ (tối đa 4). Giá mới hiện ngay trên website.</p>`;
        $("#sv-rows").addEventListener("click", async (e) => {
          const btn = e.target.closest('button[data-act="save"]');
          if (!btn) return;
          const tr = btn.closest("tr");
          const id = Number(tr.dataset.id);
          const price = Number(tr.querySelector('input[type="number"]').value);
          if (!Number.isFinite(price) || price < 0) return toast("Giá không hợp lệ.", true);
          const is_featured = tr.querySelector('input[type="checkbox"]').checked;
          try {
            await withButton(btn, "Đang lưu…", () => DB.adminUpdateService(id, { price, is_featured }));
            Object.assign(services.find((s) => s.id === id), { price, is_featured });
            toast("Đã lưu dịch vụ.");
          } catch (err) {
            toast(err.message, true);
          }
        });
      }

      function reviewsView() {
        panel.innerHTML = reviews.length
          ? `<div class="table-wrap"><table class="admin-table">
              <thead><tr><th>Ngày</th><th>Dịch vụ</th><th>Khách</th><th>Đánh giá</th><th></th></tr></thead>
              <tbody id="rv-rows">${reviews
                .map(
                  (r) => `<tr data-id="${Number(r.id)}">
                    <td>${dateVN(String(r.created_at).slice(0, 10))}</td>
                    <td>${esc(r.services && r.services.name)}</td>
                    <td>${esc(r.author_name)}</td>
                    <td><span class="star-text">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span><span class="sub">${esc(r.comment)}</span></td>
                    <td><button type="button" class="icon-btn" data-act="delete" aria-label="Xóa đánh giá">${ic("trash")}</button></td>
                  </tr>`
                )
                .join("")}</tbody></table></div>`
          : `<div class="panel empty"><h3>Chưa có đánh giá nào</h3></div>`;
        const tbody = $("#rv-rows");
        if (!tbody) return;
        tbody.addEventListener("click", async (e) => {
          const btn = e.target.closest('button[data-act="delete"]');
          if (!btn) return;
          const id = Number(btn.closest("tr").dataset.id);
          if (!confirm("Xóa đánh giá này?")) return;
          try {
            await DB.adminDeleteReview(id);
            reviews = reviews.filter((r) => r.id !== id);
            reviewsView();
            toast("Đã xóa đánh giá.");
          } catch (err) {
            toast(err.message, true);
          }
        });
      }

      // Tạo lịch hẹn hộ khách gọi điện hoặc đến tiệm (INSERT bookings)
      function createView() {
        panel.innerHTML = `
          <form class="panel" id="admin-create" novalidate style="max-width:820px">
            <h2>Tạo lịch hẹn cho khách</h2>
            <p class="muted">Dùng khi khách gọi hotline hoặc đến trực tiếp. Lịch được lưu dưới tài khoản quản trị và hiện ngay trong tab Lịch hẹn.</p>
            <div class="form-grid">
              <div class="field full"><label for="ac-service">Dịch vụ</label><select id="ac-service" name="service_id" required>${services
                .map((s) => `<option value="${Number(s.id)}">${esc(s.name)} — ${money(s.price)} / ${esc(s.unit)}</option>`)
                .join("")}</select></div>
              <div class="field"><label for="ac-name">Tên khách</label><input id="ac-name" name="owner_name" required maxlength="60"></div>
              <div class="field"><label for="ac-phone">Số điện thoại</label><input id="ac-phone" name="phone" type="tel" required pattern="[0-9+ ]{8,15}" maxlength="15"></div>
              <div class="field"><label for="ac-pet">Tên thú cưng</label><input id="ac-pet" name="pet_name" required maxlength="40"></div>
              <div class="field"><label for="ac-type">Loài</label><select id="ac-type" name="pet_type"><option>Chó</option><option>Mèo</option><option>Khác</option></select></div>
              <div class="field"><label for="ac-weight">Cân nặng (kg)</label><input id="ac-weight" name="pet_weight" type="number" required min="0.1" max="99" step="0.1"></div>
              <div class="field"><label for="ac-status">Trạng thái</label><select id="ac-status" name="status">${Object.entries(STATUS)
                .map(([k, v]) => `<option value="${k}"${k === "confirmed" ? " selected" : ""}>${v}</option>`)
                .join("")}</select></div>
              <div class="field"><label for="ac-date">Ngày hẹn</label><input id="ac-date" name="booking_date" type="date" required min="${todayISO()}" value="${todayISO()}"></div>
              <div class="field" id="ac-end-field" hidden><label for="ac-end">Ngày trả bé / đến ngày</label><input id="ac-end" name="end_date" type="date" min="${todayISO()}"></div>
              <div class="field"><label for="ac-time">Giờ hẹn</label><select id="ac-time" name="booking_time">${timeOptions("09:00")}</select></div>
              <div class="field full"><label for="ac-note">Ghi chú</label><input id="ac-note" name="note" maxlength="300" placeholder="Ví dụ: khách gọi hotline, bé sợ máy sấy"></div>
            </div>
            <div class="form-actions"><button type="submit" class="btn">${ic("calendar")} Tạo lịch hẹn</button></div>
          </form>`;
        const f = $("#admin-create");
        const acKind = () => svcKind(services.find((s) => s.id === Number(f.service_id.value)));
        const syncAc = () => {
          const k = acKind();
          $("#ac-end-field").hidden = k === "slot";
          f.end_date.required = k !== "slot";
          if (k !== "slot" && !f.end_date.value) f.end_date.value = k === "stay" ? addDays(f.booking_date.value, 1) : f.booking_date.value;
        };
        f.service_id.addEventListener("change", syncAc);
        syncAc();
        f.addEventListener("submit", async (e) => {
          e.preventDefault();
          if (!f.reportValidity()) return;
          if (f.booking_date.value < todayISO()) return toast("Ngày hẹn không được ở trong quá khứ.", true);
          if (isPastSlot(f.booking_date.value, f.booking_time.value)) return toast("Giờ hẹn hôm nay đã qua, chọn giờ khác.", true);
          const booking = {
            service_id: Number(f.service_id.value),
            owner_name: f.owner_name.value.trim(),
            phone: f.phone.value.trim(),
            pet_name: f.pet_name.value.trim(),
            pet_type: f.pet_type.value,
            pet_weight: Number(f.pet_weight.value),
            booking_date: f.booking_date.value,
            booking_time: f.booking_time.value,
            note: f.note.value.trim() || null,
            status: f.status.value,
          };
          if (acKind() !== "slot") {
            const n = stayCount(acKind(), booking.booking_date, f.end_date.value);
            if (n < 1 || daysBetween(booking.booking_date, f.end_date.value) > 30) return toast("Khoảng ngày lưu trú không hợp lệ (1–30 ngày).", true);
            booking.end_date = f.end_date.value;
          }
          try {
            const created = await withButton(f.querySelector('button[type="submit"]'), "Đang tạo…", () => DB.adminCreateBooking(booking));
            bookings.unshift(created);
            renderStats();
            toast(`Đã tạo lịch cho bé ${booking.pet_name} lúc ${booking.booking_time} ngày ${dateVN(booking.booking_date)}.`);
            f.reset();
            f.booking_date.value = todayISO();
            f.status.value = "confirmed";
          } catch (err) {
            toast(err.message, true);
          }
        });
      }

      // Khách hàng: xem danh sách tài khoản, số lịch đã đặt; sửa họ tên, số điện thoại khi khách nhờ.
      // Không xóa tài khoản ở đây (dữ liệu của khách, chỉ xóa theo yêu cầu qua Supabase Dashboard).
      async function customersView() {
        panel.innerHTML = `<p class="loading">Đang tải khách hàng…</p>`;
        let list;
        try {
          // Tab dành cho khách hàng: bỏ tài khoản quản trị khỏi danh sách
          list = (await DB.adminListCustomers()).filter((c) => !c.is_admin);
        } catch (err) {
          panel.innerHTML = `<p class="notice error">${esc(err.message)}</p>`;
          return;
        }
        panel.innerHTML = `
          <div class="toolbar"><input id="c-search" type="search" placeholder="Tìm email, tên, số điện thoại…"><span class="muted">${list.length} tài khoản</span></div>
          <div class="table-wrap"><table class="admin-table">
            <thead><tr><th>Khách hàng</th><th>Số điện thoại</th><th>Ngày tạo</th><th>Lịch đã đặt</th><th></th></tr></thead>
            <tbody id="c-rows"></tbody></table></div>
          <p class="muted" style="margin-top:12px">Tài khoản được xóa theo yêu cầu của khách trong Supabase Dashboard (Authentication &gt; Users) để tránh xóa nhầm dữ liệu.</p>`;
        const rowsEl = $("#c-rows");
        const draw = () => {
          const q = $("#c-search").value.trim().toLowerCase();
          const shown = list.filter((c) => !q || [c.email, c.full_name, c.phone].join(" ").toLowerCase().includes(q));
          rowsEl.innerHTML = shown.length
            ? shown
                .map(
                  (c) => `<tr data-id="${esc(c.id)}">
                    <td><strong>${esc(c.full_name || "(chưa có tên)")}</strong><span class="sub">${esc(c.email)}</span></td>
                    <td>${esc(c.phone || "—")}</td>
                    <td>${dateVN(String(c.created_at).slice(0, 10))}</td>
                    <td>${Number(c.bookings_count)}</td>
                    <td><button type="button" class="icon-btn" data-act="edit" aria-label="Sửa hồ sơ khách" title="Sửa họ tên, số điện thoại">${ic("user")}</button></td>
                  </tr>`
                )
                .join("")
            : `<tr><td colspan="5" class="loading">Không có khách hàng phù hợp.</td></tr>`;
        };
        $("#c-search").addEventListener("input", draw);
        rowsEl.addEventListener("click", (e) => {
          const btn = e.target.closest('button[data-act="edit"]');
          if (!btn) return;
          const tr = btn.closest("tr");
          rowsEl.querySelectorAll("tr.edit-row").forEach((r) => r.remove());
          const c = list.find((x) => x.id === tr.dataset.id);
          const er = document.createElement("tr");
          er.className = "edit-row";
          er.innerHTML = `<td colspan="5"><form class="admin-edit" novalidate><div class="form-grid">
            <div class="field"><label>Họ tên<input name="full_name" maxlength="60" value="${esc(c.full_name)}"></label></div>
            <div class="field"><label>Số điện thoại<input name="phone" pattern="[0-9+ ]{8,15}" maxlength="15" value="${esc(c.phone)}"></label></div>
          </div><div class="form-actions"><button type="submit" class="btn btn-small btn-brand">Lưu</button><button type="button" class="btn btn-small btn-outline" data-act="close">Đóng</button></div></form></td>`;
          tr.after(er);
          const f = er.querySelector("form");
          f.querySelector('[data-act="close"]').addEventListener("click", () => er.remove());
          f.addEventListener("submit", async (ev) => {
            ev.preventDefault();
            if (!f.reportValidity()) return;
            try {
              const changes = { full_name: f.full_name.value.trim(), phone: f.phone.value.trim() };
              await withButton(f.querySelector('button[type="submit"]'), "Đang lưu…", () => DB.adminUpdateProfile(c.id, changes));
              Object.assign(c, changes);
              draw();
              toast("Đã cập nhật hồ sơ khách.");
            } catch (err) {
              toast(err.message, true);
            }
          });
        });
        draw();
      }

      const views = { bookings: bookingsView, services: servicesView, reviews: reviewsView, customers: customersView, create: createView };
      root.querySelector(".tabs").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-tab]");
        if (!b) return;
        tab = b.dataset.tab;
        root.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
        views[tab]();
      });

      if (location.hash === "#tao-lich") {
        tab = "create";
        root.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.tab === "create")));
      }

      try {
        [bookings, services, reviews] = await Promise.all([DB.adminGetBookings(), DB.getServices(true), DB.adminGetReviews()]);
        renderStats();
        views[tab]();
        // Realtime: lịch mới / thay đổi hiện ngay, không cần tải lại trang
        const tabsEl = root.querySelector(".tabs");
        if (tabsEl && !root.querySelector(".live")) tabsEl.insertAdjacentHTML("beforebegin", `<p class="live"><span class="live-dot"></span> Đang cập nhật trực tiếp</p>`);
        DB.subscribeBookings(async (p) => {
          try {
            bookings = await DB.adminGetBookings();
            renderStats();
            if (tab === "bookings") views.bookings();
            if (p.eventType === "INSERT" && p.new) {
              toast(`Lịch hẹn mới: bé ${p.new.pet_name} lúc ${String(p.new.booking_time).slice(0, 5)} ngày ${dateVN(p.new.booking_date)}`);
              ding();
            }
          } catch {}
        });
      } catch (err) {
        panel.innerHTML = `<p class="notice error">${esc(err.message)}</p>`;
      }
    }

    render().catch((err) => (root.innerHTML = `<p class="notice error">${esc(err.message)}</p>`));
  }

  // ---------- Số điện thoại: điện thoại gọi trực tiếp, máy tính mở Zalo ----------
  function initPhoneLinks() {
    const canCall = matchMedia("(pointer: coarse)").matches;
    if (canCall) return;
    document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
      a.href = ZALO_URL;
      a.target = "_blank";
      a.rel = "noopener";
      a.title = "Mở Zalo để chat với Momo";
    });
  }

  // ---------- Hiệu ứng: hiện dần khi cuộn, nút lên đầu trang, pop-up ưu đãi ----------
  function initEffects() {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = document.querySelectorAll(
      ".section-head, .svc-card, .info-card, .step, .quote, .gallery figure, .feature-row, .stat, .timeline li, .collage, .split > .photo"
    );
    if (!reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) =>
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              io.unobserve(en.target);
            }
          }),
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
      targets.forEach((el, i) => {
        el.classList.add("reveal");
        el.style.transitionDelay = `${(i % 4) * 70}ms`;
        io.observe(el);
      });
      // Thẻ dịch vụ vẽ sau khi tải database: theo dõi thêm khi DOM thay đổi
      new MutationObserver((muts) =>
        muts.forEach((m) =>
          m.addedNodes.forEach((n) => {
            if (n.nodeType === 1 && n.matches(".svc-card")) {
              n.classList.add("reveal");
              io.observe(n);
            }
          })
        )
      ).observe(document.body, { childList: true, subtree: true });
    }

    const top = $(".to-top");
    if (top) {
      addEventListener("scroll", () => (top.hidden = scrollY < 600), { passive: true });
      top.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
    }

    // Pop-up ưu đãi: chỉ ở trang chủ, mỗi phiên một lần, sau 6 giây
    if (page !== "home" || new URLSearchParams(location.search).has("nopromo")) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem("momo-promo") === "1";
    } catch {}
    if (seen) return;
    setTimeout(() => {
      if (document.querySelector(".cb-panel:not([hidden])") || document.querySelector(".tour")) return;
      const m = document.createElement("div");
      m.className = "promo";
      m.innerHTML = `
        <div class="promo-box" role="dialog" aria-modal="true" aria-labelledby="promo-title">
          <button type="button" class="promo-close" aria-label="Đóng">${ic("close")}</button>
          <div class="promo-media"><img src="assets/img/photos/hero-spa.jpg" alt=""></div>
          <div class="promo-body">
            <span class="eyebrow">Ưu đãi khách mới</span>
            <h2 id="promo-title">Giảm 20% Combo Tắm &amp; Cắt tỉa</h2>
            <p class="muted">Dành cho bé lần đầu đến Momo. Tặng kèm nơ hoặc khăn cổ xinh xắn. Lễ tân áp dụng ưu đãi khi xác nhận lịch.</p>
            <div class="detail-actions">
              <a class="btn" href="service.html?id=8#dat-lich">${ic("calendar")} Đặt lịch ngay</a>
              <a class="btn btn-zalo" href="${ZALO_URL}" target="_blank" rel="noopener">${ic("zalo")} Hỏi qua Zalo</a>
            </div>
          </div>
        </div>`;
      document.body.appendChild(m);
      requestAnimationFrame(() => m.classList.add("show"));
      const close = () => {
        m.classList.remove("show");
        setTimeout(() => m.remove(), 250);
        document.removeEventListener("keydown", onKey);
      };
      const onKey = (e) => e.key === "Escape" && close();
      document.addEventListener("keydown", onKey);
      m.addEventListener("click", (e) => {
        if (e.target === m || e.target.closest(".promo-close")) close();
      });
      try {
        sessionStorage.setItem("momo-promo", "1");
      } catch {}
    }, 3000);
  }

  // ---------- Khởi động ----------
  initHeader();
  initAccountMenu();
  initEffects();
  refreshAccountLink();
  // Lần đầu vào website: hiện hướng dẫn nhanh (sau khi giao diện ổn định)
  // (không hiện cho tài khoản quản trị: hướng dẫn dành cho khách)
  setTimeout(async () => {
    if (!(await DB.isAdmin().catch(() => false))) startTour(false);
  }, 1200);
  const inits = {
    home: initHome,
    about: initAbout,
    services: initServices,
    service: initService,
    bookings: initBookings,
    account: initAccount,
    login: initLogin,
    register: initRegister,
    forgot: initForgot,
    reset: initReset,
    news: initNews,
    article: initArticle,
    admin: initAdmin,
  };
  // Link có #mục (ví dụ services.html#uu-dai): nội dung tải từ database làm trang dài ra sau khi trình duyệt
  // đã cuộn, nên cuộn lại đúng mục sau khi trang tải xong dữ liệu.
  const scrollToHash = () => {
    if (!location.hash || location.hash.length < 2) return;
    let el = null;
    try {
      el = document.querySelector(decodeURIComponent(location.hash));
    } catch {}
    if (el) el.scrollIntoView({ block: "start", behavior: "instant" });
  };
  Promise.resolve(inits[page] ? inits[page]() : null)
    .catch((err) => {
      console.error(err);
      toast(err.message || "Có lỗi xảy ra khi tải trang.", true);
    })
    .finally(() => {
      scrollToHash();
      // Ảnh lazy-load có thể làm lệch thêm một chút: kiểm tra lại sau khi tải xong
      window.addEventListener("load", scrollToHash, { once: true });
    });
  if (page !== "bookings") refreshBookingCount();
})();
