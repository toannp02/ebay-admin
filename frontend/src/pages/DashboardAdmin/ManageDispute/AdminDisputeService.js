import adminApi from '../../../services/adminApi';

class AdminDisputeService {
  async getDisputes(params = {}) {
    const res = await adminApi.getDisputes(params);
    return res.data;
  }

  async updateDispute(disputeId, payload) {
    const res = await adminApi.updateDispute(disputeId, payload);
    return res.data;
  }
}

const adminDisputeService = new AdminDisputeService();
export default adminDisputeService;
