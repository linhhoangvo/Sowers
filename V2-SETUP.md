# Sowers V2 — vận hành và đồng bộ

## Sử dụng ngay trên GitHub Pages
- Lịch workshop: lịch tháng, chọn ngày để tạo booking, bấm booking để sửa. Cảnh báo trùng giảng viên và vượt sức chứa chỉ áp dụng booking Confirmed/Completed, theo thời lượng và sức chứa đã khai báo. Không khóa booking tự động.
- Thanh toán: chọn booking, ghi cọc/thanh toán/hoàn tiền theo ngày thực tế. Thực thu ròng = tiền cọc + thanh toán - hoàn tiền. Công nợ chỉ tính booking Confirmed/Completed. Booking cũ chưa ghi giao dịch cần đối soát, không được tự coi là đã trả.
- Dữ liệu tiếp tục dùng khóa localStorage sowers_manager_v2. Xuất JSON từ tab Sao lưu trước khi thay đổi hoặc đồng bộ. Không lưu dữ liệu khách hàng nhạy cảm trong bản thử nghiệm công khai.

## Thiết lập Supabase (chưa chạy)
1. Dùng đúng dự án Supabase của Sowers; kiểm tra bảng/policy hiện tại trước khi chạy file supabase-v2.sql một lần trong SQL Editor.
2. Trong Authentication, tạo/mời hai tài khoản và tắt đăng ký công khai nếu không cần. Lấy UUID của từng người rồi thêm vào public.sowers_members qua SQL Editor. Không cấp quyền cho người khác.
3. Cập nhật auth-config.js bằng Project URL và anon/publishable key; tuyệt đối không dùng service_role hoặc secret key.
4. Kiểm tra quyền truy cập: người chưa đăng nhập và người không thuộc sowers_members không đọc/ghi được workspace. Kiểm tra cả hai tài khoản được phép.
5. Sao lưu JSON trên từng thiết bị. Chọn một thiết bị có dữ liệu đầy đủ nhất làm bản đầu tiên. Đăng nhập, bấm Tải dữ liệu chung; nếu workspace trống, bấm Đẩy dữ liệu lên. Thiết bị thứ hai sao lưu rồi tải dữ liệu chung.
6. Mỗi phiên làm việc: tải phiên bản chung trước khi chỉnh sửa, đẩy sau khi hoàn tất. Nếu phiên bản đã thay đổi, không ghi đè; sao lưu, tải và đối soát thay đổi thủ công.

## Giới hạn
- Đồng bộ snapshot thủ công, không realtime, không tự hợp nhất thay đổi. Login phục vụ đồng bộ, không khóa dữ liệu localStorage hay giao diện công khai. Token chỉ ở bộ nhớ phiên trang; cần đăng nhập lại khi hết phiên.
- Dữ liệu cũ của hai thiết bị không tự hợp nhất. Không nhập mật khẩu vào GitHub.
- Calendar hiển thị theo tháng, chưa có giao diện tuần riêng. Cảnh báo chỉ dựa trên giảng viên và sức chứa từng lớp, chưa kiểm tra sức chứa chung cả studio.
- Chưa kiểm thử end-to-end trên Supabase thật hoặc thiết bị sản xuất.
