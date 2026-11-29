# CLAUDE.md — Hướng dẫn cho AI khi làm việc trong dự án

File này được Claude Code tự đọc ở đầu mỗi phiên làm việc.

## Dự án

Website thương hiệu hư cấu **Momo Pet Hotel & Spa** (khách sạn và spa thú cưng), bài thi cuối khóa AI Vibe Coding. Hạn nộp 29/11/2026.

## Đọc trước khi code

- `PRD.md`: website cần làm gì.
- `DESIGN.md`: màu, font, thành phần giao diện.
- `DATABASE.md`: bảng, cột, hàm truy vấn.

## Quy tắc

- HTML, CSS, JavaScript thuần. Không dùng framework, không có bước build.
- Mọi đường dẫn là **tương đối** (`assets/...`, `about.html`), vì website chạy trên GitHub Pages dưới `/tên-repo/`.
- Các trang cho khách dùng chung một header và footer, có đủ link tới các trang (kể cả link "Quản trị" ở footer). Trang Quản trị có header/footer riêng (không có menu khách, nút đặt lịch, nút gọi), chỉ có link "Xem website".
- Chỉ có **một** trang đăng nhập (`login.html`) cho cả khách và admin; đăng ký ở `register.html`, quên mật khẩu ở `forgot-password.html`, đặt lại mật khẩu ở `reset-password.html`. Sau khi đăng nhập, admin vào `admin.html`, khách vào `account.html`. Vào `admin.html` khi chưa đăng nhập sẽ được chuyển về `login.html?next=admin`.
- Mọi ô mật khẩu có nút mắt hiện/ẩn (`.pw-wrap` + `.pw-toggle`, dùng `pw_field()` trong `tools/gen_pages.py` hoặc `pwField()` trong `app.js`). Header và footer sinh từ cùng một mẫu, sửa một trang thì sửa tất cả.
- Tài khoản admin không thấy form đặt lịch và form đánh giá của khách; admin tạo lịch hộ khách ở tab "Tạo lịch hẹn" (`admin.html#tao-lich`).
- Khi đổi CSS hoặc JS, tăng số `?v=` trong thẻ `<link>`/`<script>` để trình duyệt không dùng bản cũ.
- Chỉ dùng logo trong `assets/img/`. Không vẽ logo mới. Ảnh thật của chú chó Momo chỉ dùng ở trang Về chúng tôi; các trang khác dùng ảnh dịch vụ từ Unsplash/Pexels.
- Footer chỉ ghi "© 2026 Momo Pet Hotel & Spa", không ghi nguồn ảnh hay chữ "bài thi".
- Liên hệ: Zalo `https://zalo.me/0968198406`, Messenger `https://m.me/61597136690392` (hằng số `ZALO`, `MESSENGER` trong `tools/gen_pages.py`).
- Số điện thoại luôn là link `tel:`; không tự đổi sang Zalo. Thanh dọc gồm Zalo, Messenger, Gọi, vạch ngăn, Facebook, Instagram, YouTube (điện thoại chỉ hiện 3 nút đầu). Thanh trên cùng không đặt mạng xã hội.
- Menu chính có 3 mục sổ xuống (Về chúng tôi, Dịch vụ & Giá, Cẩm nang) trong mẫu `HEADER` của `tools/gen_pages.py`. Link con trỏ tới id của section (`#cau-chuyen`, `#co-so-vat-chat`, `#doi-ngu`, `#cam-ket`, `#bang-gia`, `#cua-hang`, `#danh-sach`, `#bang-gia-can-nang`, `#uu-dai`, `#chinh-sach`) hoặc tham số lọc `?nhom=`, `?chu-de=`; đổi id thì sửa cả menu.
- Đánh giá: chỉ tài khoản email có lịch `done` của gói đó (hàm `can_review` + RLS trong `supabase/features_v2.sql`). Không nới luật này ở giao diện.
- Khóa bí mật (Gemini, Telegram, Turnstile secret, WEBHOOK_SECRET) chỉ đặt trong Supabase. `config.js` chỉ chứa khóa công khai (publishable, Turnstile site key).
- API ngoài gọi từ trình duyệt: Open-Meteo (thời tiết), Nominatim + OSRM (đưa đón), Turnstile. Chỉ gửi địa chỉ khách nhập, không gửi tên hay số điện thoại.
- Link tới mục trong trang (`#uu-dai`, `#doi-ngu`…): `app.js` tự cuộn lại đúng mục sau khi dữ liệu tải xong; header dính được chừa bằng `scroll-padding-top`.
- Loại gói xác định theo `unit`: "đêm" = khách sạn, "ngày" = trông giữ, còn lại theo lần (`svcKind()` trong `app.js`). Tạm tính dùng `estimateBooking()` ở form, trang Lịch hẹn và doanh thu Quản trị; sửa công thức giá thì sửa một chỗ này.
- Trigger `bookings_guard` mới nhất nằm trong `supabase/qa_fixes.sql`; sửa luật lịch hẹn thì sửa file này.
- Trang Quản trị hiện vai trò "Quản trị viên", không in email ra màn hình (email chỉ trong tooltip).
- Menu chính: Trang chủ, Về chúng tôi, Dịch vụ & Giá, Cẩm nang, Liên hệ. Không có tab Lịch hẹn: "Lịch hẹn của tôi" nằm trong menu tài khoản (luôn có, kể cả khách chưa đăng nhập) và ở footer; huy hiệu số lịch (`#booking-count`) nằm trên nút tài khoản.
- Nút tài khoản ở header là menu sổ xuống (`refreshAccountLink()`, `initAccountMenu()` trong `app.js`); đăng xuất gọi `DB.signOut()` (luôn xóa phiên trên trình duyệt kể cả khi Supabase báo lỗi).
- Hướng dẫn nhanh: `TOUR_STEPS` trong `app.js`; thêm bước thì trỏ tới phần tử luôn có trên mọi trang khách.
- Tài khoản quản trị không hiện lịch hẹn cá nhân ở trang khách; lịch đặt hộ khách chỉ quản lý trong `admin.html`.
- Bài cẩm nang nằm trong `data/articles.json` (slug, title, category, date, image, excerpt, content). Thêm bài mới thì thêm vào file này, không tạo trang HTML mới.
- Icon dùng `assets/img/icons.svg?v=…#tên`; khi thêm icon mới vào sprite, tăng số `?v=` trong `ic()` của `tools/gen_pages.py`, `app.js`, `chatbot.js`.
- Chatbot nằm ở `assets/js/chatbot.js`: câu gõ tự do gửi tới Edge Function `supabase/functions/chat/index.ts` (Gemini), nút câu hỏi nhanh và trường hợp AI lỗi dùng luật từ khóa, giá đọc qua `DB.getServices()`; không gắn vào trang Quản trị. Khóa Gemini chỉ đặt trong Supabase Secrets (`GEMINI_API_KEY`), không bao giờ ghi vào file. Câu trả lời của AI phải qua `aiHtml()` (escape, chỉ cho link nội bộ và Zalo). Sửa thông tin cửa hàng thì sửa cả `systemPrompt()` trong function.
- Ảnh dịch vụ, cơ sở vật chất, khách hàng là ảnh thật trong `assets/img/photos/` (xem `DESIGN.md` mục 7). Không thay bằng icon hay hình vẽ.
- Không đưa mật khẩu database hay khóa secret vào bất kỳ file nào trong folder này.
- Mọi truy vấn database đi qua `assets/js/db.js`.
- Nội dung do khách nhập (tên, ghi chú, đánh giá) phải qua hàm `esc()` trước khi đưa vào HTML.
- Giao diện và nội dung bằng tiếng Việt.
- Sau mỗi prompt của người dùng, ghi thêm một mục vào `PROMPTS.md`.

## Sửa giao diện

Các trang `.html` được sinh bởi `tools/gen_pages.py` (header, footer, nội dung). Sửa file này rồi chạy `python tools/gen_pages.py`, không sửa tay từng trang.

## Chạy thử

```bash
python -m http.server 8000
```

Mở http://localhost:8000
