# Nhà Mình · Quản lý nhà trọ ngoại tuyến

**Nhà Mình** là website quản lý nhà trọ chạy cục bộ trên Windows, hỗ trợ chủ nhà, người thuê, quản trị viên và khách tìm phòng. Hệ thống tích hợp quản lý nghiệp vụ, SQLite, OCR, phân tích dữ liệu và **Nhà Mình AI** — chatbot tạo sinh chạy local bằng Ollama và Qwen3.5:4B.

Sau khi chuẩn bị môi trường và tải model, ứng dụng có thể chạy không cần Internet. Không cần API key AI, máy chủ cơ sở dữ liệu riêng, Docker hay cài thêm npm package. Các chức năng quản lý và tra cứu nghiệp vụ vẫn hoạt động khi Ollama không chạy.

![Tổng quan chủ nhà](docs/anh/tong-quan.png)

## Chức năng chính

| Nhóm | Chức năng |
|---|---|
| Quản lý nhà trọ | Khu, tòa, tầng, phòng, sơ đồ phòng, trạng thái, tài sản |
| Người thuê và hợp đồng | Hồ sơ, liên kết tài khoản, hợp đồng, gia hạn, thanh lý, tiền cọc |
| Điện nước và dịch vụ | Chỉ số, OCR hỗ trợ nhập số, đơn giá điện, nước, Internet, giữ xe, vệ sinh |
| Hóa đơn và tài chính | Lập hóa đơn, thanh toán, công nợ, thu chi, doanh thu, lợi nhuận |
| Tương tác | Tin đăng tìm phòng, đặt lịch, sự cố, thông báo thời gian thực |
| Báo cáo | Dashboard, bộ lọc theo kỳ và khu, xuất Excel/PDF |
| AI nghiệp vụ | Chatbot tra cứu (A01), OCR (A02), phát hiện bất thường (A03), dự báo (A04), trợ lý chủ nhà (A05) |
| AI tạo sinh mới | Bong bóng chat nổi, hỏi đáp phổ thông, hội thoại nhiều lượt, streaming, chạy local |
| Bảo mật | Đăng nhập, phân quyền, giới hạn dữ liệu theo tài khoản, CSRF, nhật ký |

## Công nghệ và môi trường

| Thành phần | Công nghệ |
|---|---|
| Frontend | HTML, CSS, JavaScript thuần |
| Backend | Node.js 24 hoặc 26, HTTP server tích hợp |
| Database | SQLite qua `node:sqlite` |
| AI tạo sinh | Ollama + `qwen3.5:4b` |
| AI nghiệp vụ | Truy xuất theo từ khóa và độ tương đồng, quy tắc nghiệp vụ, thống kê |
| Kiểm thử | `node --test` và bộ E2E của dự án |
| Hệ điều hành mục tiêu | Windows x64, Chrome hoặc Edge |

## Khởi động

### 1. Chuẩn bị môi trường

Cài [Node.js](https://nodejs.org/en/download) phiên bản 24 hoặc 26 cho Windows x64 và Chrome hoặc Edge nếu máy chưa có. Giữ nguyên thư mục `kit`, `vendor`, `vi-du`, giấy phép và các tệp nhị phân đi kèm. Không cần chạy `npm install`.

Để bật AI tạo sinh, cài [Ollama cho Windows](https://ollama.com/download/windows). Mở thư mục chứa `app.cjs` trong VS Code, chọn Terminal → New Terminal. Các lệnh bên dưới ưu tiên **Command Prompt (CMD)**, đồng thời các lệnh Node.js và Ollama dùng được trong PowerShell.

```bat
node -v
node kiem-tra.cjs
ollama -v
ollama list
```

Nếu danh sách đã có `qwen3.5:4b` thì không cần tải lại. Nếu chưa có, dùng kết nối mạng ổn định để tải một lần:

```bat
ollama pull qwen3.5:4b
```

Thử model:

```bat
ollama run qwen3.5:4b
```

Nhập câu hỏi tiếng Việt, sau khi nhận phản hồi nhập `/bye` để thoát. Kiểm tra Ollama API và thiết bị xử lý:

```bat
curl http://127.0.0.1:11434/api/tags
ollama ps
```

Nếu dùng PowerShell, có thể thay `curl` bằng `Invoke-RestMethod http://127.0.0.1:11434/api/tags`. Mở ứng dụng Ollama nếu API chưa hoạt động. `ollama ps` hiển thị mức sử dụng CPU/GPU khi model còn được nạp trong bộ nhớ; GPU không phải điều kiện bắt buộc để chạy nhưng có thể tăng tốc đáng kể.

### 2. Khởi tạo dữ liệu (chỉ lần đầu)

Nếu chưa có database và muốn tạo tài khoản, dữ liệu mẫu để trình diễn:

```bat
node scripts/seed.cjs
```

**Bỏ qua lệnh seed nếu dự án đã có dữ liệu.** Chạy app với DB mới chỉ tạo cấu trúc trống. Nên seed trước đăng ký để có tài khoản quản trị. Seed dừng khi đã có tài khoản hoặc tệp thông tin đăng nhập, không xóa hay trộn dữ liệu.

### 3. Chạy website

```bat
node app.cjs
```

Mở [Nhà Mình trên máy này](http://127.0.0.1:3000). Giữ terminal khi trình diễn, nhấn Ctrl+C để dừng. Những lần tiếp theo chỉ chạy `node app.cjs` hoặc nhấp đúp `chay.cmd`.

Nếu cần dùng AI, giữ Ollama chạy ở nền. Kiểm tra trạng thái từ terminal thứ hai:

```bat
curl http://127.0.0.1:3000/ai-status
```

Kết quả khi model sẵn sàng:

```json
{"ready":true,"model":"qwen3.5:4b"}
```

Nếu `ready` là `false`, vẫn có thể sử dụng các chức năng quản lý và hai chế độ tra cứu hiện có. Kiểm tra lại Ollama trước khi dùng AI phổ thông.

### 4. Tài khoản demo và phân quyền

Mở **.local/tai-khoan.txt** bằng Notepad hoặc chạy `Get-Content -Encoding UTF8 .local/tai-khoan.txt` trong terminal khác. Mật khẩu ngẫu nhiên riêng từng bản. Không quay phim hay chia sẻ tệp. Các địa chỉ dưới đây đều có đuôi `@example.test`.

| Tiền tố | Vai trò | Tình huống |
|---|---|---|
| admin | Quản trị viên | Đổi quyền, khóa tài khoản, xem nhật ký |
| chu | Chủ nhà | An Bình và Vườn Nắng, hỏi Q1–Q4 |
| chu2 | Chủ nhà | Sông Xanh, kiểm tra tách dữ liệu |
| thue | Người thuê | A101, đã gửi yêu cầu chờ duyệt |
| thue2 | Người thuê | A102, đang trả thiếu, có thể báo trả thêm |
| thue3 | Người thuê | C101 thuộc chủ thứ hai |

Tài khoản mới luôn là người thuê. Để cấp chủ nhà, quản trị mở **Tài khoản → Quản lý**. Để nhận phòng, chủ mở **Người thuê → Mời**, trao mã 24 giờ cho người dùng đúng email. Người thuê vào **Phòng của tôi → Liên kết hồ sơ**. Mã chỉ dùng một lần. Đăng nhập các vai trò bằng hồ sơ trình duyệt riêng, ví dụ Edge, Chrome và cửa sổ riêng tư.

Quên mật khẩu ở trang đầu sẽ tạo thư cho tài khoản hợp lệ trong **.local/outbox/**. Mở tệp mới nhất đúng địa chỉ, mở liên kết trên cùng máy hoặc nhập mã trong **Đặt lại mật khẩu**. Mã dùng một lần trong 15 phút. Tệp tài khoản demo ban đầu không thay đổi khi đặt mật khẩu mới. Hộp thư này chỉ phục vụ trình diễn trên máy tin cậy.

## Nhà Mình AI — chatbot tạo sinh chạy local

Bấm nút **AI** ở góc dưới bên phải website để mở cửa sổ hội thoại. Nếu vừa cập nhật mã nguồn mà chưa thấy nút, tải lại trang bằng Ctrl+F5.

### Ba chế độ trò chuyện

| Chế độ | Khả năng | Nguồn trả lời |
|---|---|---|
| AI phổ thông | Hỏi kiến thức, giải thích, dịch thuật, lập trình, toán cơ bản và trò chuyện nhiều lượt | Qwen3.5:4B qua Ollama |
| Tra cứu nhà trọ | Tra cứu phòng trống, giá thuê, dịch vụ và nội quy | Chatbot A01, dữ liệu SQLite theo phạm vi được phép |
| Trợ lý chủ nhà | Tra cứu doanh thu, lợi nhuận, công nợ, điện nước, hợp đồng | Trợ lý A05, dữ liệu trong phạm vi chủ nhà hoặc Admin |

### Phân quyền chế độ AI

| Tài khoản | AI phổ thông | Tra cứu nhà trọ | Trợ lý chủ nhà |
|---|---|---|---|
| Khách | Có | Có | Không |
| Người thuê | Có | Có | Không |
| Chủ nhà | Có | Có | Có |
| Admin | Có | Có | Có |

Chế độ Trợ lý chủ nhà chỉ xuất hiện với chủ nhà và Admin. Backend `/ask` kiểm tra vai trò từ session: khách nhận HTTP 401, người thuê nhận HTTP 403. Chủ nhà chỉ tra cứu dữ liệu thuộc phạm vi sở hữu; Admin được đọc số liệu của tất cả khu theo phạm vi quản trị hiện có. Quyền mới của Admin chỉ áp dụng cho truy vấn A05, không cấp thêm quyền tạo, sửa hoặc xóa dữ liệu. Lịch sử hội thoại bị xóa khi đổi phiên hoặc tài khoản. Các trang hỏi đáp và trợ lý nghiệp vụ cũ vẫn được giữ nguyên.

### Tính năng mới

- Bong bóng chat nổi, mở hoặc thu nhỏ, giao diện hội thoại responsive.
- Trả lời bằng mô hình ngôn ngữ thực, ưu tiên tiếng Việt, không giới hạn ở câu hỏi mẫu trong chế độ AI phổ thông.
- Streaming: hiển thị nội dung từng phần khi AI đang sinh câu trả lời.
- Gửi bằng Enter, xuống dòng bằng Shift+Enter, nút Dừng khi đang xử lý, nút Sao chép và nút `+` để bắt đầu cuộc trò chuyện mới trong chế độ đang chọn.
- AI phổ thông gửi ngữ cảnh các lượt hỏi đáp gần đây; mỗi chế độ có lịch sử riêng trong bộ nhớ của trang.
- Kiểm tra trạng thái Ollama trực tiếp trên giao diện; xử lý lỗi kết nối, giới hạn đầu vào, timeout và request đồng thời.
- Không cần API key hay dịch vụ AI cloud. Sau khi tải model, có thể thử ngắt Wi-Fi và tiếp tục dùng AI cục bộ.

### Câu hỏi thử nghiệm

| Chế độ | Câu hỏi |
|---|---|
| AI phổ thông | RAM là gì? |
| AI phổ thông | Giải thích mô hình MVC bằng tiếng Việt. |
| AI phổ thông | Giải phương trình 2x + 5 = 15. |
| AI phổ thông | Viết chương trình Hello World bằng C. |
| AI phổ thông | Tôi tên là An. / Tôi tên gì? (gửi hai lượt liên tiếp) |
| Tra cứu nhà trọ | Khu An Bình có phòng trống không? |
| Tra cứu nhà trọ | Giá Wi-Fi khu An Bình bao nhiêu? |
| Trợ lý chủ nhà | Tháng này còn những phòng nào chưa đóng tiền? |
| Trợ lý chủ nhà | Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước? |
| Trợ lý chủ nhà | Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới? |
| Trợ lý chủ nhà | Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu? |

Các câu hỏi nghiệp vụ sử dụng dữ liệu hiện tại, nên kết quả có thể thay đổi theo tài khoản, khu trọ và kỳ thống kê. Các câu hỏi AI phổ thông là gợi ý kiểm thử, không phải danh sách câu trả lời đã được xác minh hết.

### Kiến trúc tích hợp

```mermaid
flowchart TD
    UI["Bong bóng Nhà Mình AI"] --> MODE{"Chế độ do người dùng chọn"}
    MODE -->|AI phổ thông| API["Node.js: POST /ai-chat"]
    API --> LOCAL["Ollama: POST /api/chat"]
    LOCAL --> QWEN["Qwen3.5:4B"]
    MODE -->|Tra cứu nhà trọ| A01["POST /chat - A01"]
    MODE -->|Trợ lý chủ nhà| A05["POST /ask - A05"]
    A01 --> DB[(SQLite)]
    A05 --> DB
```

| Tệp | Vai trò |
|---|---|
| `server/local-ai.cjs` | Kết nối Ollama, kiểm tra model, xử lý streaming, lịch sử đầu vào, timeout và hủy request |
| `server/router.cjs` | API `GET /ai-status`, `POST /ai-chat`, session/CSRF và rate limit |
| `public/floating-ai.js` | Giao diện, lựa chọn chế độ, hội thoại và streaming |
| `public/floating-ai.css` | Thiết kế bong bóng chat và cửa sổ hội thoại |
| `public/main.js`, `public/index.html` | Tích hợp chatbot vào website |
| `server/search.cjs`, `server/assistant.cjs` | Giữ lại các engine nghiệp vụ A01 và A05 |
| `test/local-ai.test.cjs` | Kiểm thử tích hợp với Ollama mô phỏng |

### Cấu hình AI tùy chọn

Không cần đặt biến nếu dùng mặc định. Để đổi model hoặc địa chỉ Ollama, đặt biến trước khi chạy app trong CMD:

```bat
set "AI_MODEL=qwen3.5:4b"
set "OLLAMA_URL=http://127.0.0.1:11434"
node app.cjs
```

Hoặc dùng PowerShell:

```powershell
$env:AI_MODEL='qwen3.5:4b'
$env:OLLAMA_URL='http://127.0.0.1:11434'
node app.cjs
```

Cấu hình trong `server/local-ai.cjs`: context 4096 token, tối đa 768 token sinh mỗi lượt, temperature 0.4, keep-alive 5 phút, `think: false`, timeout 120 giây và chỉ một request AI phổ thông xử lý đồng thời. Frontend nhận tối đa 2000 ký tự mỗi câu hỏi phổ thông; backend giới hạn lịch sử tối đa 9 tin nhắn và 6500 ký tự tổng cộng. Không mở Ollama ra mạng công cộng.

### Phạm vi và giới hạn hiện tại

- AI phổ thông không có quyền trực tiếp đọc hoặc sửa database, thực thi SQL hay truy cập Internet. Hai chế độ nghiệp vụ gọi API cũ với quyền hiện có, không gửi kết quả nghiệp vụ vào Ollama.
- Chưa có tự động nhận diện chế độ hoặc Tool Calling để mô hình truy vấn database. Nếu Ollama lỗi, người dùng chuyển thủ công sang Tra cứu nhà trọ hoặc Trợ lý chủ nhà.
- Hội thoại chỉ tồn tại trong bộ nhớ trang, không lưu lâu dài vào SQLite; làm mới trang hoặc đổi phiên/tài khoản sẽ mất lịch sử. Ghi nhớ nhiều lượt chỉ được thiết kế cho chế độ AI phổ thông.
- Chưa có trình render Markdown, nên một số ký hiệu như `**` có thể xuất hiện nguyên văn.
- AI có thể trả lời sai, thiếu thông tin mới hoặc không xử lý được mọi câu hỏi. Số liệu tài chính, nội quy và dữ liệu nhà trọ cần đối chiếu với chế độ tra cứu nghiệp vụ.
- Nếu triển khai website từ xa, máy chủ chạy backend phải kết nối được với một máy chủ Ollama phù hợp; Ollama trên laptop không tự động phục vụ bản deploy Internet.

## Kiểm thử và phục hồi

Chạy toàn bộ kiểm thử, kiểm thử trình duyệt và sinh ERD khi cần:

```powershell
node --test
node scripts/e2e.cjs
node scripts/erd.cjs
```

### Kết quả bản nâng cấp chatbot (19/12/2026)

| Hạng mục | Kết quả ghi nhận |
|---|---|
| Kiểm thử tự động `node --test` trên Windows | **24/24 PASS**, 0 fail, khoảng 6,18 giây |
| Kiểm thử bản phân quyền AI (Node 22.16.0, `--experimental-sqlite`, môi trường kiểm tra độc lập) | **25/25 PASS**, 0 fail; cần chạy lại trên Windows sau khi cập nhật |
| Phạm vi bộ test | 23 test cũ + 1 test tích hợp chatbot với Ollama mô phỏng |
| Model thật | Đã chạy Qwen3.5:4B và ghi nhận `100% GPU` trên laptop thử nghiệm |
| Giao diện thật | Đã mở bong bóng Nhà Mình AI và nhận câu trả lời tiếng Việt từ model trên website |
| Hội thoại nhiều lượt, Dừng, mobile, ngắt Wi-Fi | Cần kiểm thử thủ công đầy đủ để xác nhận; chưa ghi nhận kết quả toàn bộ |

Test chatbot tích hợp xác minh CSRF, stream UTF-8, chuyển lịch sử đến Ollama, từ chối role không hợp lệ, kiểm tra trạng thái, lỗi kết nối và quyền khách. Model mô phỏng không chứng minh chất lượng suy luận của model thật. Chưa có kết quả E2E riêng cho giao diện chatbot mới.

### Kiểm thử bổ sung

```bat
node --check server/local-ai.cjs
node --check server/router.cjs
node --test test/local-ai.test.cjs
```

Test dùng DB tạm riêng và cổng trống. E2E chạy ẩn, chặn yêu cầu của các trang kiểm thử ra ngoài origin loopback, cập nhật ảnh dữ liệu giả ở docs/anh. Tắt Wi-Fi và mở lại URL cục bộ để diễn tập. 127.0.0.1 chỉ truy cập từ máy chạy. Thử kích thước điện thoại bằng F12 và Ctrl+Shift+M. Giấy phép có trong vendor/NOTICE.md và vendor/licenses.

| Tình huống | Cách xử lý |
|---|---|
| Không thấy bong bóng AI | Kiểm tra `public/floating-ai.js`, `public/floating-ai.css`, các tệp tích hợp và tải lại Ctrl+F5 |
| `ready:false` hoặc lỗi kết nối AI | Mở Ollama, chạy `ollama list` và `curl http://127.0.0.1:11434/api/tags` |
| `Invoke-RestMethod is not recognized` | Terminal đang là CMD; sử dụng `curl` thay thế |
| AI phản hồi chậm hoặc báo bận | Kiểm tra `ollama ps`, chờ hoặc dừng câu đang sinh, giảm tải các ứng dụng chiếm RAM/VRAM |
| AI không biết giá phòng/doanh thu | Chọn chế độ Tra cứu nhà trọ hoặc Trợ lý chủ nhà thay vì AI phổ thông |
| Máy không nhận node | Xem DOC_TRUOC.md, thử `where.exe node` và `node -v` |
| Cổng bận | Kiểm tra máy chủ đã chạy. Có thể đặt `$env:PORT='3100'` rồi chạy lại và mở cổng 3100 |
| Muốn trình diễn lại từ đầu | Dùng terminal mới, đặt `$env:DB_PATH='.local/lan-hai/nha.sqlite'` rồi seed và chạy trong cùng terminal. Tệp tài khoản và outbox nằm cạnh DB này |
| Chưa thấy hóa đơn | Chọn đúng kỳ. Xem danh sách còn thiếu, thêm đủ 5 giá và điện nước lần lượt từ kỳ đầu. Nhấn Chạy bù |
| Đổi tháng so với ngày seed | Xem lại kỳ cũ bằng bộ chọn tháng. Để có mẫu mới theo ngày hôm nay, dùng DB ở thư mục mới |
| OCR mờ hoặc sai | Chọn một dòng chữ số, điều chỉnh tương phản, sửa số và xác nhận. Có thể nhập tay |
| Không mở được trình duyệt tự động | Đặt biến NHATRO_BROWSER thành đường dẫn tuyệt đối tới chrome.exe hoặc msedge.exe, chạy lại E2E |

Sao lưu khi đã dừng app. Chép tệp .local/nha.sqlite và các tệp cùng tên có hậu tố nếu còn sang thư mục riêng có ngày, giữ thông tin đăng nhập ở chỗ an toàn. Để phục hồi, làm việc trên bản sao trong thư mục mới, đặt DB_PATH trỏ tới bản sao, chạy app rồi kiểm tra số phòng, kỳ và công nợ. Không ghi đè bản duy nhất. Không đồng bộ DB, thư, ảnh riêng hay khóa truy cập lên GitHub.

## Bàn giao mã nguồn

Mã nguồn đã công bố tại [tio-hash/NhaTro](https://github.com/tio-hash/NhaTro). Bản sửa P0–P3 trước nâng cấp AI được ghi nhận tại commit [81a6bc4](https://github.com/tio-hash/NhaTro/commit/81a6bc4). Bản nâng cấp chatbot local bổ sung 8 tệp mới hoặc sửa đổi; xem [AI_HUONG_DAN.md](AI_HUONG_DAN.md).

Khi khởi động, máy chủ tự nâng DB phiên bản 1 lên 2 trong giao dịch. Sao lưu trước khi nâng cấp. Hóa đơn cũ được giữ nguyên. Nếu phát hiện hạn trước ngày nhận phòng, đối chiếu hợp đồng, chỉ điều chỉnh hóa đơn chưa trả sau khi xác nhận với chủ và lưu nhật ký. Không đổi hạn các kỳ cũ theo ngày chạy bù.

Khi thanh lý sớm, mở Hóa đơn ở kỳ thanh lý để kiểm tra mức giảm, tiền đã thu và số cần hoàn. Chỉ nhấn Xác nhận đã hoàn sau khi thực trả. Thanh toán có bộ lọc Chờ duyệt mọi kỳ.

Trợ lý phân biệt 6 tháng trước đã kết thúc, 6 tháng gần nhất gồm tháng hiện tại và một tháng cụ thể cách đây 3 tháng. Phòng giữ chỗ không được tính là phòng trống.

## Đọc và trình bày

- [Hướng dẫn chatbot AI local](AI_HUONG_DAN.md) — tài liệu của bản nâng cấp. Các tài liệu AI nghiệp vụ và đối chiếu bên dưới mô tả hệ thống gốc.
- [Kịch bản demo 8–10 phút](docs/DEMO.md) và [đối chiếu 38 mã](docs/DOI_CHIEU.md)
- [Phân tích và quyền](docs/PHAN_TICH.md), [ERD ngoại tuyến](docs/ERD.html), [từ điển dữ liệu](docs/ERD.md), [AI](docs/AI.md)
- [Báo cáo](docs/BAO_CAO.md), [thuyết trình](docs/THUYET_TRINH.md), [vấn đáp](docs/VAN_DAP.md), [nhật ký](TIEN_DO.md)
