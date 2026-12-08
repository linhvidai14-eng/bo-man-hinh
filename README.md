# Bọ Màn Hình 🐜

Côn trùng giả lập bò trên màn hình Windows, đúng kích thước và tốc độ ngoài đời: kiến, gián, ruồi, nhện, bọ rùa, châu chấu, bọ ngựa, chuồn chuồn, bướm đêm, rết, muỗi, dế, bọ cánh cứng, giọt nước, nước loang trong màn. Thêm hiệu ứng "màn hình hỏng" (vỡ kính, sọc, loang mực) và nhân vật tự tạo từ ảnh, kể cả dựng 3D bằng AI.

> **Phần mềm phi thương mại**, làm ra để **trêu bạn bè, vui chơi và học tập** (mô phỏng chuyển động, đồ hoạ, Electron, three.js). Không bán, không dùng cho mục đích thương mại. Xem [LICENSE](LICENSE).
>
> Trêu vui thôi nhé: đừng dùng để làm người khác hoảng sợ thật, và đừng dùng trên máy không phải của bạn khi chưa được phép.

*English summary at the bottom.*

---

## Tải và chạy (không cần cài)

1. Vào trang [**Releases**](../../releases/latest) và tải `BoManHinh-win-x64.zip`.
2. Giải nén ra một thư mục bất kỳ, ví dụ `D:\BoManHinh`.
3. Chạy **`BoManHinh.exe`**.
   - Lần đầu Windows SmartScreen có thể cảnh báo, vì app chưa ký số. Bấm **More info → Run anyway**.
4. *(Tuỳ chọn)* Chuột phải `install-shortcuts.ps1` → **Run with PowerShell**. Lệnh này tạo lối tắt ở Start Menu và Desktop, kèm phím **Ctrl+Alt+Shift+B** để mở app.

Cài đặt và nhân vật tự tạo được lưu trong thư mục `data\` cạnh file exe. Muốn mang sang máy khác thì chép cả thư mục. Gỡ app chỉ cần xoá thư mục.

Yêu cầu: Windows 10/11 64-bit. Hiệu ứng 3D cần card đồ hoạ hỗ trợ WebGL; máy văn phòng thường đều có.

## Giao diện

- **Thanh điều khiển nổi** ở cạnh dưới màn hình gồm các nút:
  - **＋ Thả**: chọn loài hoặc nhân vật
  - **★ Nhân vật**, **💥 Hiệu ứng**
  - **Ẩn bọ**, **Dừng**, **Theo chuột**, **Dọn**
  - **📏 Cỡ**: chỉnh cỡ từng con, cả loài hoặc tất cả
  - **📌 Tự ẩn**: thanh thu vào mép màn hình, rê chuột sát mép đó để gọi lại
  - **✕ Ẩn thanh**: ẩn hẳn (Ctrl+Alt+H để hiện)
  - **Cài đặt**, **Hướng dẫn**, **Tắt**
- Cách dùng thanh:
  - Giữ chỗ trống trên thanh để kéo đi bất cứ đâu.
  - Bấm 🐜 để thu gọn thanh thành nút tròn.
  - **Ctrl+Alt+H** ẩn hoặc hiện thanh.
- **Cửa sổ Cài đặt** có các tab: Thả con vật · Nhân vật tự tạo · Cài đặt chung · Phím tắt · Nâng cao · Hướng dẫn.
- **Biểu tượng con kiến ở khay hệ thống** (góc phải thanh taskbar): bấm trái mở Cài đặt, bấm phải mở menu nhanh.

Cửa sổ phủ trong suốt và luôn nằm trên cùng. Chuột vẫn bấm xuyên qua xuống các ứng dụng bên dưới, trừ khi bạn trỏ đúng vào một con vật.

## Thao tác chuột

| Thao tác | Kết quả |
|---|---|
| Nhấp vào con vật | đập bẹp: có vết bẹp, chân co giật, tiếng "bẹp" |
| Giữ chuột + kéo | nhấc con vật lên, chân quẫy loạn |
| Kéo, vung rồi thả | ném con vật đi; tiếp đất xong nó bỏ chạy |
| Nhấp vào giọt nước | giọt văng tung toé |
| Kéo giọt nước | kéo giọt đi, để lại vệt |

## Chỉnh cỡ

- **Khi thả:** chọn cỡ (%) trên thẻ của từng loài ở tab *Thả con vật*. Menu **＋ Thả** và phím tắt cũng dùng cỡ này.
- **Đang trên màn hình:** tab **Cỡ từng con** cho chỉnh tất cả, cả loài hoặc từng con.
- **Nhanh nhất:** lăn chuột ngay trên con vật.

## Hiệu ứng hỏng màn hình

Bấm **💥 Hiệu ứng** và chọn một loại. Sau đó **bấm chuột** vào chỗ muốn đặt, đặt bao nhiêu lần cũng được. **Chuột phải** hoặc **Esc** để thôi. Cách khác: đưa chuột tới chỗ đó rồi bấm **Ctrl+Alt+E**.

Muốn giữ phím rồi mới bấm (Ctrl, Alt hoặc Shift) thì đổi trong menu Hiệu ứng → **Cách đặt**, hoặc trong Cài đặt chung. Cách này giúp bạn vẫn dùng chuột bình thường khi không giữ phím.

| Hiệu ứng | Mô tả |
|---|---|
| Màn hình vỡ | kính nứt mạng nhện, vết nứt dài chạy ra mép, tâm vụn, có tiếng kính vỡ |
| Sọc ngang / Sọc dọc | các đường màu, có đường nhấp nháy, có dải nhiễu |
| Vệt loang nước | nước vào trong màn, loang dần, viền cầu vồng |
| Mực LCD tràn | mảng đen mép răng cưa lan dần |
| Điểm chết / kẹt màu | vài điểm ảnh đen hoặc kẹt màu |
| Nhiễu chớp | khối nhiễu màu chớp ngẫu nhiên |

Nút **Dọn** xoá hết mọi thứ trên màn.

## Phím tắt mặc định

Đổi được trong **Cài đặt → Phím tắt**.

| Phím | Chức năng |
|---|---|
| Ctrl+Alt+H | Ẩn / hiện thanh điều khiển |
| Ctrl+Alt+B | Ẩn / hiện tất cả |
| Ctrl+Alt+O | Mở cài đặt |
| **Ctrl+Alt+Q** | **Tắt ứng dụng** |
| Ctrl+Alt+X | Dọn sạch màn hình |
| Ctrl+Alt+T | Bật/tắt bò theo con trỏ |
| Ctrl+Alt+P | Tạm dừng |
| Ctrl+Alt+K / G / F / N / W | Thả kiến / gián / ruồi / nhện / giọt nước |
| Ctrl+Alt+C | Thả nhân vật tự tạo |
| Ctrl+Alt+E | Đặt hiệu ứng đang chọn tại con trỏ |

## Các loài có sẵn (số liệu thật)

| Loài | Kích thước | Tốc độ |
|---|---|---|
| Kiến đen | 4 mm | 15–35 mm/s, bước chân ~10 Hz |
| Kiến lửa siêu nhỏ | 2.4 mm | 10–25 mm/s |
| Gián Đức | 13 mm | đi 40–120 mm/s, chạy 350 mm/s |
| Gián Mỹ | 35 mm | chạy ~1 m/s |
| Ruồi nhà | 7 mm | bò, bay 0.5–1.4 m/s, đứng chà chân |
| Bọ rùa | 7 mm | 8–18 mm/s |
| Nhện nhà | thân 9 mm | lao nhanh rồi đứng im |
| Gián Việt Nam | 35 mm | chạy ~0.9 m/s |
| Rết | 80 mm | bò uốn lượn, chân đạp theo sóng |
| Muỗi vằn | 7 mm | lượn quanh con trỏ rồi đậu |
| Dế | 24 mm | búng nhảy, thỉnh thoảng gáy |
| Bọ cánh cứng | 40 mm | đi chậm, 4 mẫu (kiến vương, cánh cam…) |
| Gián đen con | 8 mm | chạy ~25 cm/s |
| Châu chấu | 40 mm | đi chậm, búng nhảy xa |
| Bọ ngựa | 60 mm | đi lắc lư, quay đầu nhìn con trỏ |
| Chuồn chuồn | 55 mm | lao thẳng rồi đứng lơ lửng |
| Bướm đêm | 22 mm | bay chập chờn, đậu lâu |
| Giọt nước | 1–4 mm | đọng, trượt kiểu "dính rồi trượt", nhập vào nhau |

Bọ rùa, châu chấu, bọ ngựa, chuồn chuồn và bướm đêm có **nhiều mẫu màu**: chọn ở tab *Thả con vật*, hoặc để ngẫu nhiên.

**Để kích thước đúng như ngoài đời, nhập đúng cỡ màn hình (inch) trong Cài đặt chung.**

Côn trùng đi theo dáng 3 chân luân phiên, nhện đi 4 chân luân phiên. Bàn chân bám cố định xuống mặt kính cho tới lượt bước; khớp gối tính bằng IK 2 đoạn. Chế độ **Theo chuột** làm cả đàn bò theo con trỏ.

## Nhân vật tự tạo

Bấm **★ Nhân vật**, rồi kéo thả ảnh hoặc model vào khung. Có các kiểu:

- **Ảnh 2D (sticker)**: tách nền ảnh, xoay theo hướng bò.
- **Ảnh → 3D (thổi phồng)**: dựng lưới 3D phồng từ ảnh ngay trên máy, có ánh sáng thật, gắn được chân giả lập.
- **Model 3D (.glb / .gltf / .obj)**: nếu model có animation tên chứa walk/run/crawl thì app tự chạy animation đó.
- **Ảnh → 3D bằng AI (TripoSR)**: dựng model 3D thật từ một ảnh. Cần cài thêm, xem mục dưới.

**Kiểu chuyển động** áp dụng cho model tĩnh: 4 chân, 2 chân, trườn hoặc nhún nhảy. App biến dạng lưới 3D theo quãng đường đi, nên chân không bị trượt. Thân nhún và nghiêng khi rẽ.

### AI ảnh → 3D (TripoSR), tuỳ chọn

Cần những thứ sau:
- Card NVIDIA có khoảng 6 GB VRAM trở lên
- [Python 3.10](https://www.python.org/downloads/release/python-31011/)
- [Git](https://git-scm.com/)
- Khoảng 6 GB dung lượng trống

Cách cài:

1. Mở PowerShell trong thư mục app và chạy:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\triposr\setup-triposr.ps1
   ```
   Script tải [TripoSR](https://github.com/VAST-AI-Research/TripoSR) vào thư mục `TripoSR` cạnh app, tạo venv, cài PyTorch CUDA, rồi vá phần marching cubes để chạy trên Windows mà không cần biên dịch.
2. Mở lại app. Tab **Nhân vật tự tạo** sẽ báo "Đã cài TripoSR".
3. Chọn kiểu **Ảnh → 3D bằng AI**. Lần đầu app tải model khoảng 1.7 GB, các lần sau mỗi ảnh mất vài giây.

Muốn dùng công cụ khác (Stable Fast 3D, Hunyuan3D…) thì nhập lệnh trong **Cài đặt → Nâng cao**. Trong lệnh, `{input}` là ảnh và `{outdir}` là thư mục xuất.

## Chạy từ mã nguồn

Cần Node.js 18 trở lên.

```powershell
git clone https://github.com/linhvidai14-eng/bo-man-hinh.git
cd bo-man-hinh
npm install
npm start
```

Đóng gói bản portable: `npm run pack`. Kết quả nằm trong `dist\`.

Kiểm thử:
- `npx electron . --selftest`: tự kiểm tra đập, kéo, ném, bò theo chuột, giọt nước.
- `npx electron . --demo --snap=out.png@3`: thả mỗi loài một nhóm rồi chụp màn hình.

Cấu trúc mã:

| File | Nội dung |
|---|---|
| `main.js` | cửa sổ phủ, khay, phím tắt, IPC |
| `overlay.js` | vòng lặp mô phỏng, chuột |
| `species.js` | dữ liệu và hình vẽ từng loài |
| `creature.js` | dáng đi, IK chân, giọt nước |
| `effects.js` | hiệu ứng hỏng màn |
| `three-layer.js` | nhân vật 3D, hoạt ảnh thủ tục |
| `settings.*`, `controlbar.html` | giao diện |

---

## English summary

**Bọ Màn Hình** ("Screen Bugs") is a free, **non-commercial** prank, fun and learning app for Windows. Realistic, true-to-scale ants, cockroaches, flies, spiders and water drops crawl over your desktop. You can squash them, drag them or throw them, or let them follow your cursor. You can also add fake "broken screen" effects with Ctrl+Click: cracked glass, line defects, water damage, dead pixels and glitches. Custom characters can be made from images, 3D models, or AI image-to-3D via the optional TripoSR setup.

- **Download:** Releases → `BoManHinh-win-x64.zip`. Unzip it and run `BoManHinh.exe`. No install is needed.
- **Quit:** Ctrl+Alt+Q, the **Tắt** button on the floating bar, or the tray icon menu.
- **Settings:** Ctrl+Alt+O. **Clear all:** Ctrl+Alt+X.
- **License:** non-commercial use only. See [LICENSE](LICENSE).
