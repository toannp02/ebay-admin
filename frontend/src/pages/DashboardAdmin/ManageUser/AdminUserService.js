import adminApi from '../../../services/adminApi';

const AdminUserService = {
  getAllUsers: (params) => adminApi.getUsers(params).then((r) => r.data),
  getUserDetails: (id) => adminApi.getUserDetails(id).then((r) => r.data),
  updateUser: (id, data) => adminApi.updateUser(id, data).then((r) => r.data),
  deleteUser: (id) => adminApi.deleteUser(id).then((r) => r.data),
  createAdminUser: (data) => adminApi.createAdminUser(data).then((r) => r.data),
};

export default AdminUserService;
