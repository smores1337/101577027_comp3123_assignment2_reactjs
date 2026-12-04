const { matchedData } = require('express-validator');
const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { saveImage, deleteImage } = require('../utils/fileStorage');

const FIELDS = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];

function pickFields(data) {
  const out = {};
  for (const f of FIELDS) if (data[f] !== undefined) out[f] = data[f];
  return out;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Loads an employee and enforces ownership: 404 if it does not exist,
// 403 if it belongs to someone else.
async function findOwnedEmployee(eid, userId) {
  const emp = await Employee.findById(eid);
  if (!emp) throw new ApiError(404, 'Employee not found.');
  if (emp.user.toString() !== userId) {
    logger.warn('Authorization failed: employee owned by another user', { employee_id: eid, user_id: userId });
    throw new ApiError(403, 'You do not have permission to access this employee.');
  }
  return emp;
}

// GET /api/v1/emp/employees
async function listEmployees(req, res) {
  const employees = await Employee.find({ user: req.user.id }).sort({ created_at: -1 });
  res.status(200).json(employees);
}

// GET /api/v1/emp/employees/search?department=&position=
async function searchEmployees(req, res) {
  const { department, position } = matchedData(req, { locations: ['query'] });
  // Owner filter is always applied, so search can never leak other users' data.
  const filter = { user: req.user.id };
  if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' };
  if (position) filter.position = { $regex: escapeRegex(position), $options: 'i' };

  const employees = await Employee.find(filter).sort({ created_at: -1 });
  logger.info('Employee search', { user_id: req.user.id, department, position, results: employees.length });
  res.status(200).json(employees);
}

// POST /api/v1/emp/employees  (JSON or multipart/form-data with profile_picture)
async function createEmployee(req, res) {
  const data = pickFields(matchedData(req, { locations: ['body'] }));
  let picture = null;
  if (req.file) picture = await saveImage(req.file);

  try {
    const emp = await Employee.create({ ...data, profile_picture: picture, user: req.user.id });
    logger.info('Employee created', { employee_id: emp._id.toString(), user_id: req.user.id });
    res.status(201).json({
      status: true,
      message: 'Employee created successfully.',
      employee_id: emp._id,
      employee: emp,
    });
  } catch (err) {
    await deleteImage(picture); // don't leave orphaned files behind
    throw err;
  }
}

// GET /api/v1/emp/employees/:eid
async function getEmployee(req, res) {
  const emp = await findOwnedEmployee(req.params.eid, req.user.id);
  res.status(200).json(emp);
}

// PUT /api/v1/emp/employees/:eid  (JSON or multipart/form-data)
async function updateEmployee(req, res) {
  const emp = await findOwnedEmployee(req.params.eid, req.user.id);
  const data = pickFields(matchedData(req, { locations: ['body'] }));
  const removePicture = String(req.body.remove_picture) === 'true';

  if (!Object.keys(data).length && !req.file && !removePicture) {
    throw new ApiError(400, 'No valid fields provided to update.');
  }

  const oldPicture = emp.profile_picture;
  let newPicture;
  if (req.file) newPicture = await saveImage(req.file);

  Object.assign(emp, data);
  if (newPicture) emp.profile_picture = newPicture;
  else if (removePicture) emp.profile_picture = null;

  try {
    await emp.save();
  } catch (err) {
    await deleteImage(newPicture);
    throw err;
  }
  if (oldPicture && oldPicture !== emp.profile_picture) await deleteImage(oldPicture);

  logger.info('Employee updated', { employee_id: emp._id.toString(), user_id: req.user.id });
  res.status(200).json({
    status: true,
    message: 'Employee details updated successfully.',
    employee: emp,
  });
}

// DELETE /api/v1/emp/employees?eid=xxx
async function deleteEmployee(req, res) {
  const { eid } = matchedData(req, { locations: ['query'] });
  const emp = await findOwnedEmployee(eid, req.user.id);
  await Employee.deleteOne({ _id: emp._id, user: req.user.id });
  await deleteImage(emp.profile_picture);
  logger.info('Employee deleted', { employee_id: eid, user_id: req.user.id });
  res.status(204).send();
}

module.exports = {
  listEmployees,
  searchEmployees,
  createEmployee,
  getEmployee,
  updateEmployee,
  deleteEmployee,
};
