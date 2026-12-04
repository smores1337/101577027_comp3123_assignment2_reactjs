const express = require('express');
const ctrl = require('../controllers/employeeController');
const rules = require('../validators/employeeValidators');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { uploadProfilePicture } = require('../middleware/upload');

const router = express.Router();

// Every employee route requires a valid JWT.
router.use(auth);

router.get('/employees', ctrl.listEmployees);
// /search must be registered before /:eid so "search" is not treated as an ID.
router.get('/employees/search', rules.searchRules, validate, ctrl.searchEmployees);
router.post('/employees', uploadProfilePicture, rules.createRules, validate, ctrl.createEmployee);
router.get('/employees/:eid', rules.getByIdRules, validate, ctrl.getEmployee);
router.put('/employees/:eid', uploadProfilePicture, rules.updateRules, validate, ctrl.updateEmployee);
router.delete('/employees', rules.deleteRules, validate, ctrl.deleteEmployee);

module.exports = router;
