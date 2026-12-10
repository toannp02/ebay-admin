import adminApi from '../../../services/adminApi';

class AdminReviewService {
  async getReviews(params = {}) {
    const res = await adminApi.getReviews(params);
    return res.data;
  }

  async deleteReview(reviewId) {
    const res = await adminApi.deleteReview(reviewId);
    return res.data;
  }
}

const adminReviewService = new AdminReviewService();
export default adminReviewService;
