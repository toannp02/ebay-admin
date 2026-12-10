import adminApi from '../../../services/adminApi';

class VoucherService {
  async getVouchers(params = {}) {
    try {
      const response = await adminApi.getVouchers(params);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getVoucherById(id) {
    try {
      const response = await adminApi.getVoucherById(id);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async createVoucher(voucherData) {
    try {
      const response = await adminApi.createVoucher(voucherData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async updateVoucher(id, voucherData) {
    try {
      const response = await adminApi.updateVoucher(id, voucherData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async deleteVoucher(id) {
    try {
      const response = await adminApi.deleteVoucher(id);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async toggleVoucherStatus(id) {
    try {
      const response = await adminApi.toggleVoucherStatus(id);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  handleError(error) {
    if (error.response) {
      const message =
        error.response.data?.message || 'Lỗi từ máy chủ khi xử lý voucher';
      const err = new Error(message);
      err.status = error.response.status;
      return err;
    }
    return new Error(error.message || 'Không thể kết nối tới máy chủ');
  }
}

const voucherService = new VoucherService();
export default voucherService;
