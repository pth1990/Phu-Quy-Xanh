# Xanh Phú Quý — Công cụ minh họa bảo hiểm

Công cụ tính toán & minh họa sản phẩm bảo hiểm liên kết đơn vị **Xanh Phú Quý** (Manulife Việt Nam).

## Tính năng

- Nhập thông số: tuổi, giới tính, STBH, phí cơ bản, thời hạn đóng phí, phí đóng thêm
- Phân bổ nhiều quỹ đầu tư với tỷ lệ % tùy chọn
- Tự động tính tỷ suất bình quân gia quyền
- 7 bảng minh họa: phí, quyền lợi cao/thấp (2 kịch bản đóng phí), chi tiết quỹ
- **Xuất PDF** đầy đủ các bảng
- Responsive cho mobile & desktop

## Deploy lên Vercel (miễn phí)

### Cách 1: Deploy từ GitHub (khuyến nghị)

1. Tạo repo mới trên GitHub
2. Push code lên:
   ```bash
   git init
   git add .
   git commit -m "Xanh Phu Quy Calculator"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```
3. Vào [vercel.com](https://vercel.com) → Sign up bằng GitHub
4. Click **"Add New Project"** → Import repo vừa tạo
5. Vercel tự nhận diện Vite → Click **"Deploy"**
6. Xong! Bạn sẽ có link dạng `your-project.vercel.app`

### Cách 2: Deploy trực tiếp bằng Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

### Cách 3: Deploy lên Netlify

1. Vào [app.netlify.com](https://app.netlify.com)
2. Kéo thả thư mục `dist/` vào trang Netlify
3. Done!

## Chạy local

```bash
npm install
npm run dev
```

## Lưu ý

- Đây là công cụ **tham khảo**, không phải TLMHBH chính thức
- Phí rủi ro là giá trị gần đúng
- Tỷ suất đầu tư minh họa **không được đảm bảo**
