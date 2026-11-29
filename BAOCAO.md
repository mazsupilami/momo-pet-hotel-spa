# BÁO CÁO BÀI THI CUỐI KHÓA — AI VIBE CODING

## Website Momo Pet Hotel & Spa

| | Liên kết |
|---|---|
| Website (GitHub Pages) | https://mazsupilami.github.io/momo-pet-hotel-spa/ |
| Mã nguồn (GitHub, Public) | https://github.com/mazsupilami/momo-pet-hotel-spa |
| Facebook | https://www.facebook.com/profile.php?id=61597136690392 |
| Instagram | https://www.instagram.com/momo_suteki/ |
| YouTube | https://www.youtube.com/@MomoPetHotelSpa |

### Tài khoản dùng thử

Đăng nhập ở nút **Đăng nhập** góc phải menu (cần tích ô "Xác minh bạn là con người").

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Khách thử 1 | khachthu.momo@example.com | Momo-v0lh2C7blg |
| Khách thử 2 | khachthu2.momo@example.com | @Momo2911 |
| Quản trị | thandongdatviet@gmail.com | @Momospa |

Gợi ý thử: khách đặt lịch (khách sạn chọn ngày nhận, ngày trả) → lịch tự hiện ở trang Quản trị → admin chuyển lịch sang "Hoàn thành" → khách vào lại gói đó để viết đánh giá kèm ảnh bé. Các tài khoản này chỉ dùng cho bài thi; mật khẩu sẽ được đổi sau khi chấm.

---

## 1. Mô tả dự án

<img src="assets/img/logo.svg" alt="Logo Momo Pet Hotel & Spa" width="280">

- **Lĩnh vực**: khách sạn và spa chăm sóc thú cưng (chó, mèo): tắm gội, cắt tỉa, phòng lưu trú có camera, trông giữ ban ngày.
- **Thương hiệu**: **Momo Pet Hotel & Spa**, thương hiệu **hư cấu** tạo riêng cho bài thi. Chọn chủ đề thú cưng để khác với các bài bán quần áo, đồ ăn thường gặp.
- **Câu chuyện**: tiệm ra đời từ Momo, cô chó của gia đình người làm bài. Địa chỉ: 177 Tôn Thất Thuyết, Phường Khánh Hội, TP. Hồ Chí Minh (theo đơn vị hành chính mới). Hotline 0968 198 406.
- **Logo**: được **tạo trước** khi dựng trang, vẽ bằng SVG theo dáng Momo thật (lông đen vện vàng, một tai dựng một tai cụp, lè lưỡi, vòng xích bạc). Mọi trang, favicon, Facebook, Instagram, YouTube đều dùng đúng logo này.
  - `assets/img/logo.svg` (nền sáng), `assets/img/logo-light.svg` (nền tối), `assets/img/logo-mark.svg` (favicon, ảnh đại diện mạng xã hội).
- **Công nghệ**: HTML, CSS, JavaScript thuần (không framework); **Supabase** (PostgreSQL + Auth) làm database; **GitHub Pages** để deploy.
- **Ảnh**: ảnh chụp thật từ Unsplash, Pexels (miễn phí bản quyền).

## 2. Các trang trong dự án

Website có 14 trang. Tất cả các trang khách dùng chung header (menu) và footer, nên trang nào cũng dẫn được tới các trang còn lại.

| # | Trang | File | Nội dung chính |
|---|---|---|---|
| 1 | **Trang chủ** | `index.html` | Banner, số liệu, dịch vụ nổi bật (đọc từ database), lý do chọn Momo, quy trình 4 bước, **video YouTube**, dàn thú cưng ló đầu, đánh giá khách hàng, thư viện ảnh, 3 bài cẩm nang mới, hỏi đáp |
| 2 | **Về chúng tôi** | `about.html` | Câu chuyện Momo (ảnh thật của Momo), mốc thời gian, **Cam kết chất lượng**, cơ sở vật chất, đội ngũ, **bảng giá** (từ database), **video giới thiệu của shop trên YouTube** |
| 3 | Dịch vụ & Bảng giá | `services.html` | Toàn bộ gói dịch vụ từ database, lọc theo nhóm Spa / Khách sạn / Combo / Tại nhà, bảng giá theo cân nặng, **Ưu đãi** |
| 4 | **Chi tiết dịch vụ** | `service.html?id=…` | Thông tin gói, giá, **form đặt lịch**, đánh giá của khách |
| 5 | Lịch hẹn của tôi | `bookings.html` | Xem, **sửa**, **hủy** lịch hẹn |
| 6 | Liên hệ | `contact.html` | Địa chỉ, giờ mở cửa, hotline, **Google Map** |
| 7 | Đăng nhập | `login.html` | Một trang đăng nhập chung cho khách và admin |
| 8 | Đăng ký | `register.html` | Tạo tài khoản khách |
| 9 | Quên mật khẩu | `forgot-password.html` | Gửi email khôi phục mật khẩu |
| 10 | Đặt lại mật khẩu | `reset-password.html` | Mở từ liên kết trong email |
| 11 | Tài khoản của tôi | `account.html` | Sửa họ tên, số điện thoại, đổi mật khẩu, đăng xuất |
| 12 | Quản trị | `admin.html` | Giao diện riêng cho admin |
| 13 | Cẩm nang | `cam-nang.html` | 6 bài viết chăm sóc thú cưng, lọc theo chủ đề |
| 14 | Bài viết | `bai-viet.html?slug=…` | Nội dung bài cẩm nang, bài liên quan, nút tư vấn Zalo |
| 15 | Thêm mạng xã hội vào thanh dọc, kiểm tra tài khoản khách thử, ghi tài khoản chấm bài, đánh giá menu sổ xuống, chatbot AI bằng Google Gemini | Thanh dọc 6 nút; SQL kiểm tra tài khoản khách; file tài khoản test cho giáo viên; đánh giá menu sổ xuống và hạn mức miễn phí Gemini |
| 16 | Làm menu sổ xuống như petservicehcm.com | Menu sổ xuống cho Về chúng tôi, Dịch vụ & Giá, Cẩm nang; lọc sẵn theo nhóm/chủ đề; gập mở trên điện thoại |
| 17 | Làm chatbot AI bằng Google Gemini | Edge Function `chat` gọi Gemini (gói miễn phí), khóa API giữ trên Supabase, tự quay về chatbot từ khóa khi AI lỗi |
| 18 | Đặt lịch không cần tài khoản có hợp lý? Ai cũng viết đánh giá được có hợp lý? | Giữ đặt lịch không cần tài khoản; đánh giá chỉ cho khách đã hoàn thành dịch vụ |
| 19 | Làm luật đánh giá và các API: Telegram, Realtime, phí đưa đón, thời tiết, thêm vào lịch, ảnh đánh giá, chống spam | Xem mục 3.5b |
| 20 | Link Ưu đãi ở footer chưa tới đúng chỗ, cơ sở vật chất thiếu hình, thêm ảnh nhân viên, có nên thêm thanh tìm kiếm? | Sửa cuộn tới mục, 3 ảnh cơ sở vật chất, 4 thẻ nhân viên có ảnh; đánh giá thanh tìm kiếm |
| 21 | Khách sạn và trông giữ có nên dùng chung form với spa? | Giữ một form, các ô đổi theo loại gói; thêm ngày trả bé, chế độ ăn, thuốc, tạm tính tiền |
| 22 | Đánh giá logic Quản trị, vai trò, lịch đã hủy, gợi ý địa chỉ; đóng vai tester kiểm tra toàn bộ | Xem mục 3.8b |
| 23 | Tạo Turnstile giúp | Tạo widget, gắn Site key, bật CAPTCHA, kiểm tra chặn đúng |
| 24 | Chạy kiểm thử phía Quản trị | Đạt các bước; sửa lỗi admin sửa hồ sơ khách |
| 25 | Có nên bỏ "Tải file .ics"? | Gộp thành một nút "Thêm vào lịch", giữ link nhỏ cho iPhone/Outlook |
| 26 | Vì sao thanh dọc trên điện thoại ít kênh hơn? Kiểm tra lần cuối trước khi nộp | Giải thích thiết kế; kiểm tra repo Public, 14 trang, API, giao diện điện thoại; chụp lại ảnh báo cáo |
| 27 | Đăng xuất không được, không tạo được tài khoản khách | Sửa đăng xuất (Supabase trả 403), trang Đăng ký báo rõ; kiểm tra đủ module tài khoản cùng người dùng |
| 28 | Ghi tài khoản vào báo cáo; hướng dẫn nhanh, menu tài khoản, tách lịch hẹn của admin | Mục Tài khoản dùng thử; hướng dẫn 5 bước; menu tài khoản sổ xuống; admin không có lịch hẹn cá nhân |
| 29 | Có cần tab Lịch hẹn khi menu tài khoản đã có? Khách không tài khoản xem lịch ở đâu, có còn lưu? | Bỏ tab Lịch hẹn; Lịch hẹn của tôi luôn trong menu tài khoản; huy hiệu lên nút tài khoản; giải thích phiên khách lưu trên trình duyệt |
| 30 | Kiểm tra lần cuối trước khi nộp | Chụp lại ảnh theo menu mới; kiểm tra repo, website, báo cáo |
| 31 | Đã bật lại hướng dẫn nhanh chưa? | Kiểm tra trên website thật: hướng dẫn vẫn bật cho khách, chỉ ẩn với link có `?notour` và với admin |
| 32 | Momo là giống cái | Đổi "chú chó" thành "cô chó" Momo ở trang Về chúng tôi, menu và các file .md |

| Trang chủ | Về chúng tôi |
|---|---|
| ![Trang chủ](docs/screenshots/index.png) | ![Về chúng tôi](docs/screenshots/about.png) |

| Dịch vụ | Chi tiết dịch vụ |
|---|---|
| ![Dịch vụ](docs/screenshots/services.png) | ![Chi tiết dịch vụ](docs/screenshots/service-detail.png) |

| Liên hệ (Google Map) | Lịch hẹn của tôi |
|---|---|
| ![Liên hệ](docs/screenshots/contact.png) | ![Lịch hẹn](docs/screenshots/bookings.png) |

| Đăng nhập | Đăng ký |
|---|---|
| ![Đăng nhập](docs/screenshots/login.png) | ![Đăng ký](docs/screenshots/register.png) |

| Quên mật khẩu | Quản trị |
|---|---|
| ![Quên mật khẩu](docs/screenshots/forgot-password.png) | ![Quản trị](docs/screenshots/admin.jpg) |

| Cẩm nang | Bài viết |
|---|---|
| ![Cẩm nang](docs/screenshots/cam-nang.png) | ![Bài viết](docs/screenshots/bai-viet.png) |

| Pop-up ưu đãi khách mới (Trang chủ) |  |
|---|---|
| ![Pop-up ưu đãi](docs/screenshots/promo-popup.png) |  |

Ảnh chụp từ website đã deploy ngày 29/11/2026. Giao diện điện thoại đã kiểm thử ở khung 375px (xem mục 3.8b).

## 3. Các chức năng được thực hiện

### 3.1. Database Supabase

| Bảng | Dùng cho |
|---|---|
| `services` | 9 gói dịch vụ, giá, ảnh (dữ liệu gốc: `data/services.csv`) |
| `bookings` | Lịch hẹn của khách, có trạng thái chờ xác nhận / đã xác nhận / hoàn thành / đã hủy |
| `reviews` | Đánh giá của khách cho từng gói |
| `profiles` | Họ tên, số điện thoại của khách có tài khoản |
| `admins` | Danh sách tài khoản quản trị |

Mã tạo bảng và quy tắc bảo mật (Row Level Security) nằm trong `supabase/schema.sql` và `supabase/auth_admin.sql`. Khách chỉ đọc và sửa được dữ liệu của chính mình; quyền admin kiểm tra bằng hàm `is_admin()` trong database.

### 3.2. Chức năng chỉnh sửa database (insert, update, delete)

| Chức năng | Thao tác | Bảng | Ở đâu |
|---|---|---|---|
| Đặt lịch hẹn | **INSERT** | `bookings` | Chi tiết dịch vụ |
| Sửa ngày giờ, cân nặng thú cưng, ghi chú | **UPDATE** | `bookings` | Lịch hẹn của tôi |
| Hủy lịch hẹn | **DELETE** | `bookings` | Lịch hẹn của tôi |
| Gửi đánh giá | **INSERT** | `reviews` | Chi tiết dịch vụ |
| Đăng ký, sửa thông tin tài khoản | **INSERT / UPDATE** | `profiles` | Đăng ký, Tài khoản của tôi |
| Admin đổi trạng thái lịch hẹn | **UPDATE** | `bookings` | Quản trị |
| Admin xóa lịch hẹn, xóa đánh giá | **DELETE** | `bookings`, `reviews` | Quản trị |
| Admin sửa giá, chọn dịch vụ nổi bật | **UPDATE** | `services` | Quản trị |
| Admin tạo lịch hộ khách gọi hotline | **INSERT** | `bookings` | Quản trị, tab Tạo lịch hẹn |

### 3.3. Tài khoản và quản trị

- Khách **không bắt buộc** đăng nhập để đặt lịch (Supabase cấp phiên ẩn danh). Khi tạo tài khoản, các lịch đã đặt được giữ lại.
- Một trang đăng nhập chung: admin đăng nhập xong vào trang Quản trị, khách vào trang Tài khoản.
- Nút mắt hiện/ẩn mật khẩu ở mọi ô mật khẩu; trang Đăng ký kiểm tra hai mật khẩu khớp nhau.
- Khôi phục mật khẩu qua email (`resetPasswordForEmail`).
- Trang Quản trị: thống kê (tổng lịch, chờ xác nhận, lịch hôm nay, doanh thu dự kiến), tìm kiếm và lọc lịch hẹn, đổi trạng thái, xóa; tạo lịch hộ khách gọi hotline; sửa giá dịch vụ; xóa đánh giá.
- Phân vai rõ ràng: admin không dùng form đặt lịch và form đánh giá của khách (lịch sẽ gắn sai tài khoản, đánh giá phải là của khách). Thay vào đó admin thấy thông báo và nút sang trang Quản trị.

### 3.4. Liên hệ nhanh và chatbot

- **Thanh liên hệ dọc** bên trái: Zalo, Messenger, Gọi, rồi Facebook, Instagram, YouTube (điện thoại chỉ hiện 3 nút đầu). Thanh trên cùng chỉ có địa chỉ, giờ mở cửa, hotline. Bản trước lặp mạng xã hội ở cả thanh ngang và thanh dọc, nhiều số điện thoại cùng mở Zalo; đã gom lại để mỗi kênh chỉ xuất hiện một lần.
- **Bấm số điện thoại** luôn là gọi; nhắn Zalo dùng nút Zalo riêng (thanh dọc, trang Liên hệ, chi tiết dịch vụ, chatbot).
- **Chatbot "Trợ lý Momo"** (`assets/js/chatbot.js`): khung chat góc phải dưới, có nút câu hỏi nhanh. Trả lời tự động theo từ khóa tiếng Việt (có hoặc không dấu): bảng giá và giá từng gói (đọc trực tiếp từ bảng `services` trên Supabase), cách đặt/đổi/hủy lịch, giờ mở cửa, địa chỉ, khách sạn, đưa đón, phụ thu cân nặng, tiêm phòng, nhận mèo. Câu ngoài phạm vi được chuyển sang Zalo của lễ tân. Chatbot chạy hoàn toàn trên trình duyệt nên dùng được trên GitHub Pages, không tốn phí.
- **Chatbot AI bằng Google Gemini** (`supabase/functions/chat/index.ts`): câu khách gõ tự do được gửi tới một Supabase Edge Function, function gọi Gemini API (gói miễn phí của Google AI Studio, không cần thẻ) kèm thông tin cửa hàng và bảng giá đọc từ database. Khóa API chỉ nằm trong Secrets của Supabase, không có trong code hay GitHub. Nút câu hỏi nhanh vẫn trả lời theo từ khóa để tiết kiệm lượt. Khi AI lỗi, hết lượt miễn phí trong ngày hoặc chưa cài, chatbot tự quay về trả lời theo từ khóa. Câu trả lời của AI được lọc an toàn: chỉ giữ chữ đậm, xuống dòng và link tới trang nội bộ hoặc Zalo.

### 3.5. Học hỏi từ website tham khảo

- **Bảng giá theo cân nặng** (dưới 10 kg, 10–20 kg, trên 20 kg) tính tự động từ database ở trang Dịch vụ.
- **Đưa đón tận nhà** (miễn phí 3 km), mục **lưu ý trước khi đặt lịch**, hỏi đáp mới.
- **Dịch vụ tại nhà** (Tắm & vệ sinh tại nhà, Cắt tỉa tại nhà), **Ưu đãi** (khách mới -20%, thẻ 10+1, lưu trú từ 5 đêm -10%), **Cam kết chất lượng** (6 cam kết, quy trình xử lý phản hồi 3 bước, bảng tình huống và cách hỗ trợ). Học từ petservicehcm.com.
- **Cẩm nang** (học từ mục Tin tức của cherrypetcoffee.com): 6 bài viết, lọc theo chủ đề, trang chi tiết có bài liên quan; 3 bài mới nhất hiện ở Trang chủ; chatbot trả lời câu hỏi về cẩm nang, ưu đãi, dịch vụ tại nhà.
- **Menu sổ xuống** (học từ petservicehcm.com): "Về chúng tôi", "Dịch vụ & Giá" (Spa & Grooming, Khách sạn & Tại nhà, Bảng giá, thẻ ưu đãi khách mới), "Cẩm nang" theo chủ đề. Mỗi mục con dẫn thẳng tới đúng phần trang hoặc danh sách đã lọc sẵn; trên điện thoại gập mở trong menu ☰; dùng được bằng bàn phím (Tab, Esc).
- **Pop-up ưu đãi khách mới** ở trang chủ (sau 3 giây, mỗi phiên một lần), **dàn thú cưng ló đầu trên thanh đỏ** (rê chuột thì bé nhô lên và hiện giống, tính cách), hiệu ứng **rê chuột** trên thẻ, icon, menu, logo và hiệu ứng **hiện dần khi cuộn**, nút **lên đầu trang**.

### 3.5b. Tích hợp API (nâng cấp lần 2)

- **Đánh giá có xác thực**: chỉ khách có tài khoản và lịch hẹn đã "Hoàn thành" mới đánh giá được, mỗi lịch một lần, nhãn "Đã sử dụng dịch vụ". Luật nằm trong database (RLS), không lách được bằng cách gọi API trực tiếp. Lịch đã hoàn thành không sửa, không xóa được.
- **Ảnh bé trong đánh giá**: Supabase Storage, ảnh thu nhỏ trên trình duyệt trước khi tải lên.
- **Telegram Bot API**: khách đặt lịch, điện thoại của tiệm nhận tin ngay (Database Webhook gọi Edge Function `notify-booking`).
- **Supabase Realtime**: trang Quản trị tự hiện lịch mới, có âm báo và dấu "Đang cập nhật trực tiếp".
- **Tính phí đưa đón theo khoảng cách**: Geolocation của trình duyệt, OpenStreetMap Nominatim (địa chỉ sang tọa độ), OSRM (quãng đường xe chạy).
- **Thời tiết Sài Gòn**: Open-Meteo, kèm lời khuyên chăm sóc bé theo nhiệt độ, mưa, UV.
- **Thêm vào lịch**: một nút "Thêm vào lịch" (Google Calendar), kèm link nhỏ tải file lịch cho iPhone/Outlook, có nhắc trước 2 tiếng.
- **Lưu trú nhiều ngày**: form đặt lịch tự đổi theo loại gói. Khách sạn chọn ngày nhận, ngày trả, giờ nhận, chế độ ăn, thuốc; trông giữ chọn từ ngày đến ngày; spa giữ ngày và giờ. Tạm tính tiền hiện ngay (số đêm × giá × hệ số cân nặng, giảm 10% từ 5 đêm). Trang Lịch hẹn, Quản trị (doanh thu, lịch hôm nay gồm bé đang lưu trú), Telegram và nút thêm vào lịch đều hiện khoảng ngày.
- **Menu tài khoản sổ xuống** (học từ website của bạn cùng lớp): hiện vai trò (Khách / Khách hàng / Quản trị viên), 3 lịch hẹn sắp tới, các mục nhanh, đăng xuất ngay trong menu.
- **Hướng dẫn nhanh lần đầu**: 5 bước giới thiệu menu, đặt lịch, tài khoản, liên hệ nhanh, trợ lý AI; xem lại trong menu tài khoản.
- **Chống spam**: Cloudflare Turnstile qua CAPTCHA của Supabase Auth cho đặt lịch, đăng nhập, đăng ký, quên mật khẩu.

### 3.6. Nhúng

- **Video YouTube** ở Trang chủ (quy trình grooming) và ở trang Về chúng tôi (video giới thiệu của chính shop).
- **Google Map** ở trang Liên hệ, trỏ đúng 177 Tôn Thất Thuyết, có nút Chỉ đường.

### 3.7. Khác

- Giao diện đáp ứng điện thoại (menu ☰, lưới 1 cột), nút gọi hotline nổi.
- Facebook Page, Instagram, kênh YouTube của shop với logo, ảnh bìa, bài đăng, video; website liên kết tới cả ba.

### 3.8. Kết quả kiểm thử

| Kiểm thử | Kết quả |
|---|---|
| Khách ẩn danh đặt lịch, sửa, hủy (trên máy và trên GitHub Pages) | Đạt |
| Đăng ký tài khoản, lịch đặt trước được giữ lại | Đạt |
| Đăng nhập sai mật khẩu báo lỗi tiếng Việt; đăng nhập đúng | Đạt |
| Sửa họ tên, số điện thoại; form đặt lịch tự điền | Đạt |
| Khách mở trang Quản trị bị chặn; khách tự đổi trạng thái lịch bị database chặn | Đạt |
| Admin đổi trạng thái, sửa giá, xóa lịch, xóa đánh giá | Đạt |
| Gửi email khôi phục mật khẩu (Supabase ghi nhận `mail.send`) | Đạt |
| 14 trang trên GitHub Pages trả về 200, không tràn ngang trên điện thoại | Đạt |
| Chatbot trả lời 14 câu hỏi mẫu (giá, đặt lịch, giờ mở cửa, đưa đón, cân nặng, mèo, khách sạn…) | Đạt |
| Chatbot AI (Gemini): tính giá theo cân nặng, áp ưu đãi lưu trú, từ chối câu lạc đề, nhớ ngữ cảnh; trang lạ gọi function bị chặn | Đạt |
| Đặt lịch mới, database gọi `notify-booking`, Telegram nhận tin (log POST 200) | Đạt |
| Đặt Phòng Deluxe 6 đêm: lưu ngày trả, chế độ ăn, thuốc; tạm tính 1.966.000đ (đã giảm 10%); Telegram nhận tin | Đạt |
| Thanh dọc hiện đủ icon Zalo, Messenger, Gọi; số điện thoại là link gọi | Đạt |
| Pop-up sau 3 giây; dàn thú cưng hiện chú thích khi rê chuột; Cẩm nang lọc theo chủ đề, mở bài viết | Đạt |

### 3.8b. Kiểm thử toàn bộ (đóng vai tester)

| Hạng mục | Cách kiểm tra | Kết quả |
|---|---|---|
| Link, ảnh, mục `#` | Quét 14 trang HTML và link trong JavaScript | Không có link hỏng, không thiếu ảnh |
| Hiển thị điện thoại | Mở 17 trang (kể cả dịch vụ, bài viết không tồn tại) ở khung 375px | Không tràn ngang, không ảnh lỗi |
| Trang cần đăng nhập | Mở Tài khoản, Quản trị khi chưa đăng nhập | Chuyển về Đăng nhập |
| Lịch đã hủy khách vẫn sửa được | Đọc code, thử trên trang Lịch hẹn | **Lỗi, đã sửa** (giao diện + database) |
| Đổi giờ lịch đã xác nhận vẫn giữ "Đã xác nhận" | Đọc trigger | **Lỗi logic, đã sửa**: quay về "Chờ xác nhận" |
| Đặt được giờ đã qua trong ngày | Thử đặt 09:00 lúc tối | **Lỗi, đã sửa** |
| Huy hiệu số lịch đếm cả lịch đã hủy, đã qua | Đọc code | **Lỗi, đã sửa**: chỉ đếm lịch sắp tới |
| Địa chỉ đưa đón trùng tên tính sai | Thử "Nguyễn Hữu Cảnh" | **Đã sửa**: danh sách gợi ý, hiện địa chỉ đã chọn; chỉnh tọa độ tiệm |
| Quản trị chỉ đổi trạng thái, không sửa được lịch | Đánh giá nghiệp vụ | **Đã bổ sung** sửa lịch trong bảng |
| Quản trị không xem được khách đăng ký | Đánh giá nghiệp vụ | **Đã bổ sung** tab Khách hàng |
| Trang Quản trị hiện email admin | Đánh giá bảo mật | **Đã sửa**: hiện vai trò "Quản trị viên" |
| Phiên khách gọi hàm danh sách khách hàng | Gọi `admin_list_customers` khi không phải admin | Bị chặn |
| Khách gửi lịch kèm trạng thái "Đã xác nhận", tự đổi trạng thái | Gọi thẳng database bằng phiên khách | Lịch lưu thành "Chờ xác nhận"; đổi trạng thái bị chặn |
| Khách ẩn danh gửi đánh giá | Gọi hàm gửi đánh giá | Bị chặn |
| Đăng xuất (admin) không thoát | Bấm Đăng xuất ở trang Quản trị | **Lỗi, đã sửa**: Supabase trả 403 cho lệnh hủy phiên nên thư viện giữ phiên; nay luôn xóa phiên trên trình duyệt. Thử lại: về trang Đăng nhập, mở `admin.html` bị chuyển về đăng nhập |
| Tạo tài khoản khách khi đang là admin | Mở trang Đăng ký | **Đã sửa**: trước đây tự chuyển trang không báo; nay báo đang đăng nhập và có nút Đăng xuất |
| Đăng ký khách mới (Khách thử 2) | Người dùng tự nhập và tích ô xác minh | Vào trang Tài khoản, hồ sơ lưu đúng |
| Trang Tài khoản của khách | Sửa số điện thoại, mở form đặt lịch, mở trang Quản trị | Lưu được; form tự điền; trang Quản trị báo không có quyền |
| Khách đăng xuất | Bấm Đăng xuất | Về trang Đăng nhập; mở Tài khoản bị chuyển về đăng nhập |
| Đăng nhập sai / đúng mật khẩu | Người dùng tự thử | Sai: báo lỗi tiếng Việt; đúng: vào trang Tài khoản |
| Đăng nhập admin, tab Khách hàng, admin đăng xuất | Người dùng đăng nhập; Claude kiểm tra | Vào trang Quản trị; tab Khách hàng có tài khoản mới, không có admin; đăng xuất thoát thật |
| Menu tài khoản của khách | Đăng nhập Khách thử 1, Khách thử 2 trên website thật | Hiện vai trò, tên, email, lịch sắp tới, huy hiệu số lịch; đăng xuất ngay trong menu |
| Hướng dẫn nhanh khi tab mở ở chế độ nền | Mở website ở tab nền rồi phóng to cửa sổ | **Lỗi, đã sửa**: khung viền co về góc trái; nay chỉ bật khi tab hiển thị và tính lại bước khi đổi kích thước |
| Menu tài khoản của admin, trang Lịch hẹn của tôi khi là admin | Người dùng đăng nhập admin | Nhãn Quản trị viên, không có huy hiệu số lịch; trang Lịch hẹn báo không có lịch cá nhân, có nút vào Quản trị |
| Chống spam (Turnstile) | Tạo phiên khách không có mã / mã giả; khách mới bấm đặt lịch khi chưa tích ô | Supabase từ chối; website báo cần tích ô xác minh |
| Quản trị: vai trò, cập nhật trực tiếp | Mở trang Quản trị trên website thật | Hiện "Quản trị viên", "Đang cập nhật trực tiếp"; lịch mới bật thông báo qua Realtime |
| Quản trị: tạo và sửa lịch lưu trú | Tạo Deluxe 2 đêm, sửa giờ, cân nặng, ngày trả thành 3 đêm | Đạt, không nhân đôi dòng |
| Quản trị: doanh thu theo số đêm | Xác nhận rồi hủy lịch 3 đêm bé 8 kg | Doanh thu +840.000đ rồi trở lại; đạt |
| Quản trị: sửa số điện thoại khách | Tab Khách hàng | **Lỗi quyền (upsert), đã sửa**; thử lại đạt và trả về số cũ |
| Quản trị: xóa lịch | Xóa lịch thử | Đạt |
| Khách đổi giờ lịch đã xác nhận | Admin xác nhận, khách đổi 10:00 → 11:00 | Khách thấy cảnh báo trước; lịch về "Chờ xác nhận"; trang admin tự cập nhật (Realtime) |
| Lịch đã hủy phía khách | Admin hủy, khách mở Lịch hẹn và gọi thẳng database | Không còn nút Sửa/Hủy; sửa và xóa đều bị database chặn; huy hiệu không đếm lịch đã hủy |

### 3.9. Hướng phát triển

- Phân quyền nhiều vai trò: Chủ tiệm (toàn quyền), Lễ tân (lịch hẹn, khách hàng), Thợ (chỉ xem lịch của mình). Hiện dùng một vai trò quản trị vì tiệm nhỏ và bài thi chỉ có một người quản lý.
- Quản lý phòng trống (24 phòng): bảng phòng và giữ chỗ theo ngày, để khách thấy còn phòng hay không trước khi đặt. Hiện lễ tân xác nhận qua Zalo.

## 4. Các file .md và chức năng

| File | Chức năng |
|---|---|
| `PRD.md` | **Product Requirements Document**: mô tả thương hiệu, người dùng, các trang, danh sách chức năng và thao tác database. AI đọc file này trước khi code để làm đúng và đủ yêu cầu, không làm thừa. |
| `DESIGN.md` | **Quy chuẩn giao diện**: màu sắc (biến CSS), font, bố cục chung, thành phần, icon, logo, ảnh. AI đọc file này mỗi khi sửa giao diện để mọi trang nhất quán. |
| `DATABASE.md` | Thiết kế các bảng, cột, quy tắc bảo mật, hàm truy vấn trong `db.js`, các bước cài đặt Supabase. |
| `CLAUDE.md` | Quy tắc cho AI (Claude Code) khi làm việc trong dự án; được tự đọc ở đầu mỗi phiên: đường dẫn tương đối, header/footer chung, không đưa mật khẩu lên repo, ghi nhật ký prompt… |
| `PROMPTS.md` | Nhật ký toàn bộ prompt theo thứ tự và kết quả của từng prompt. |
| `README.md` | Giới thiệu dự án, link website, cấu trúc thư mục, cách chạy trên máy. |
| `BAOCAO.md` | Báo cáo này. |

## 5. Thứ tự các prompt và kết quả

Chi tiết từng prompt ở **[PROMPTS.md](PROMPTS.md)**. Tóm tắt:

| # | Prompt | Kết quả chính |
|---|---|---|
| 1 | Đọc đề thi, đề xuất phương án, kế hoạch | Phân tích thang điểm và lỗi trừ điểm, chọn HTML/JS + Supabase + GitHub Pages |
| 2 | Chọn thương hiệu hư cấu | Bản nháp thương hiệu cà phê (sau đó được thay) |
| 3 | Đổi sang Momo Pet Hotel & Spa | Logo, file .md, CSV, schema Supabase, 6 trang, đặt/sửa/hủy lịch, nhúng Map và YouTube |
| 4 | Chuyển folder, kết nối Supabase, dùng ảnh thật | Kết nối database, 20 ảnh thật, thiết kế lại |
| 5 | Momo là chó, địa chỉ thật, giao diện chuyên nghiệp | Logo chó, giao diện thương mại, địa chỉ và bản đồ mới |
| 6 | Địa danh mới, hotline thật, mạng xã hội, đăng nhập, Admin | Phường Khánh Hội, hotline thật, tài khoản khách, trang Quản trị |
| 7 | Ảnh thật của Momo | Vẽ lại logo theo Momo, đưa ảnh Momo vào website |
| 8 | Tạo Facebook Page | Page có logo, ảnh bìa, thông tin, 3 bài đăng |
| 9 | Tách giao diện Admin, gộp đăng nhập | Header riêng cho Admin, phân luồng theo vai trò |
| 10 | Hiện mật khẩu, tách Đăng nhập/Đăng ký, khôi phục mật khẩu | 4 trang xác thực mới, nút mắt, email khôi phục |
| 11 | Instagram, YouTube, test toàn bộ, deploy | Test đạt, deploy GitHub Pages, Instagram 3 bài, YouTube ảnh bìa + video, báo cáo này |
| 12 | Admin đăng nhập vẫn đặt lịch được, có đúng không? | Ẩn form đặt lịch/đánh giá với admin, thêm tab Tạo lịch hẹn hộ khách trong Quản trị |
| 13 | Bỏ chữ ở footer, học 2 website thú cưng, bỏ ảnh Momo, liên hệ Zalo, chatbot; hiệu ứng rê chuột, pop-up, đàn chó | Footer gọn, ảnh dịch vụ, thanh mạng xã hội + Zalo, chatbot, bảng giá theo cân nặng, đưa đón, pop-up, dải ảnh chạy ngang, hiệu ứng |
| 14 | Ảnh Momo ở trang Về chúng tôi, giảm trùng lặp liên hệ, dịch vụ tại nhà, cam kết, ưu đãi, cẩm nang, dàn thú cưng | Gom liên hệ (thanh dọc 3 nút, bỏ đổi số sang Zalo), sửa icon trắng, dịch vụ tại nhà, Ưu đãi, Cam kết chất lượng, 2 trang Cẩm nang, dàn thú cưng ló đầu, pop-up 3 giây |

## Đối chiếu tiêu chí chấm

| Tiêu chí | Điểm | Đáp ứng |
|---|---|---|
| Ít nhất 3 trang: Trang chủ, Về chúng tôi, Chi tiết | 3 | 14 trang, có đủ 3 trang bắt buộc |
| Database CSV / SQLite / Supabase | 3 | Supabase 5 bảng + `data/services.csv` |
| Ít nhất 2 chức năng chỉnh sửa database | 2 | Insert, update, delete trên `bookings`, `reviews`, `profiles`, `services` |
| Nhúng Google Map hoặc YouTube | 0,5 | Cả Google Map và 2 video YouTube |
| Sử dụng file .md | 0,5 | 7 file .md |
| Push GitHub, để Public | 0,5 | https://github.com/mazsupilami/momo-pet-hotel-spa |
| Deploy | 0,5 | https://mazsupilami.github.io/momo-pet-hotel-spa/ |
| Các trang liên kết với nhau | — | Header và footer chung trên mọi trang |
| Thương hiệu hư cấu phải tạo logo trước và dùng đúng logo | — | Logo SVG tạo trước, dùng thống nhất trên website và mạng xã hội |
