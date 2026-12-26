# AGENTS.md

Hướng dẫn cho mọi AI agent (Claude Code, Codex, Cursor, …) làm việc trong repo này.

## Quy tắc bắt buộc: nâng phiên bản mỗi khi sửa code

Mỗi task có thay đổi code **phải** nâng số phiên bản ngay trong task đó, trước khi báo hoàn thành.
Task chưa nâng phiên bản là task chưa xong.

- "Code" gồm: `*.js`, `*.css`, `*.html`, `manifest.json`, `icons/`.
- Không nâng khi task chỉ sửa tài liệu (`README.md` ngoài dòng phiên bản, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`).
- Một task chỉ nâng **một lần**, theo mức cao nhất trong các thay đổi của task đó. Không nâng sau từng lần sửa file.

### Chuẩn: Semantic Versioning 2.0.0 (`MAJOR.MINOR.PATCH`)

| Mức | Khi nào | Ví dụ trong repo này |
|---|---|---|
| **PATCH** | Sửa lỗi, sửa giao diện/màu, chỉnh chữ hiển thị, refactor hoặc tăng tốc mà không đổi hành vi | Sửa màu đúng/sai trong dark mode, sửa selector bị trang đổi DOM |
| **MINOR** | Thêm tính năng tương thích ngược | Phím tắt mới, tùy chọn mới trong popup, bảng màu mới, thêm `permissions` |
| **MAJOR** | Thay đổi phá vỡ thói quen hoặc dữ liệu cũ | Bỏ tính năng/phím tắt, đổi phím tắt mặc định, đổi khóa `chrome.storage` làm mất cài đặt cũ |

- Nâng một mức thì đặt các mức thấp hơn về 0: `0.2.5 → 0.3.0`, `1.4.2 → 2.0.0`.
- Khi MAJOR còn là `0` (giai đoạn phát triển ban đầu), thay đổi phá vỡ chỉ nâng **MINOR**.
- Chỉ lên `1.0.0` khi người dùng yêu cầu rõ.

### Ràng buộc của extension (Chrome/Brave và Firefox)

Trường `"version"` trong `manifest.json` chỉ nhận 1–4 số nguyên (0–65535), ngăn bằng dấu chấm, không có số 0 ở đầu.
Không dùng hậu tố kiểu `-beta`, `-rc.1`, `+build`: extension sẽ không nạp được.

Chrome/Brave và Firefox dùng chung một codebase, một `manifest.json` và một file zip:

- Không bao giờ đổi `browser_specific_settings.gecko.id`: đổi là người dùng Firefox mất dữ liệu và không cập nhật được.
- Không dùng API chỉ có ở một trình duyệt mà không có phương án dự phòng.
- Nếu sau này thêm background script: Firefox cần `background.scripts`, Chrome cần `background.service_worker`.
- Trong popup, ghi cài đặt ngay (flush): Firefox hủy popup trước khi debounce kịp chạy.

### Các chỗ phải cập nhật (phải khớp nhau)

1. `manifest.json` → `"version": "X.Y.Z"`
2. `README.md` → dòng đầu `# Dungmori Study Plus (vX.Y.Z)`
3. `CHANGELOG.md` → thêm mục mới ở đầu, theo chuẩn [Keep a Changelog 1.1.0](https://keepachangelog.com/vi/1.1.0/):

   ```markdown
   ## [X.Y.Z] - YYYY-MM-DD
   ### Added | Changed | Fixed | Removed
   - Mô tả ngắn, viết cho người dùng đọc.
   ```

   Chỉ dùng các nhóm có thay đổi. Ngày theo ISO 8601.

Kiểm tra trước khi báo xong:

```bash
grep -n '"version"' manifest.json; head -1 README.md; grep -m1 -n '^## \[' CHANGELOG.md
```

Ba dòng phải cùng một số phiên bản.

### Báo cáo

Câu trả lời cuối của task phải ghi rõ: phiên bản cũ → phiên bản mới, và mức nâng (PATCH/MINOR/MAJOR) kèm lý do một dòng.

## Kiểm thử

- Test logic thuần (không cần `npm install`, Node ≥ 20): `node --test`
- Fixture DOM cục bộ (chỉ nghe `127.0.0.1:8765`): `node dev/serve.js` rồi mở `/dev/fixture/lesson.html` hoặc `/dev/fixture/exercise.html`.
- Checklist smoke hồi quy: `docs/qa-checklist.md`.
- Đóng gói: `git archive --format=zip -o dungmori-plus.zip HEAD` (đóng gói commit cuối).
- `npx web-ext lint` phải báo 0 lỗi (có một cảnh báo đã biết `UNSAFE_VAR_ASSIGNMENT` cho SVG tĩnh trong `content.js`). Chạy trên thư mục giải nén từ zip phát hành (`--source-dir`).

## Thêm tính năng mới

- Mỗi tính năng mới là một file riêng trong `features/<tên>.js`, đăng ký vào `globalThis.DMX.features`:
  `{ id, help?, init?(ctx), onKey?(e, k), ensure?(ctx), hint?(ctx) }`.
- Thứ tự nạp trong `manifest.json` (`content_scripts[0].js`): `shared/defaults.js` → `shared/store.js` → `lib/*.js` → `features/*.js` → **`content.js` luôn cuối**.
- Dùng `ctx.SEL`, `ctx.S` (getter, không lưu bản sao), `ctx.h`, `ctx.toast`, `ctx.osd`, `ctx.overlay`, `ctx.on`/`ctx.emit`.
- `ensure(ctx)` phải nhẹ (trung bình ≤ 2 ms); lỗi trong feature chỉ log cảnh báo một lần (`[DMX] <id>`).
