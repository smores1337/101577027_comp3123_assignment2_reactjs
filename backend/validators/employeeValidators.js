const { body, param, query, oneOf } = require('express-validator');

const NAME_REGEX = /^[\p{L}][\p{L} .'-]*$/u;

// Field rules shared by create (all required) and update (all optional).
function employeeFieldRules(required) {
  const field = (name) => {
    const chain = body(name);
    return required
      ? chain.exists({ values: 'falsy' }).withMessage(`${name} is required.`).bail()
      : chain.optional({ values: 'falsy' });
  };

  return [
    field('first_name').isString().trim()
      .isLength({ min: 1, max: 50 }).withMessage('First name must be 1-50 characters.').bail()
      .matches(NAME_REGEX).withMessage('First name contains invalid characters.'),
    field('last_name').isString().trim()
      .isLength({ min: 1, max: 50 }).withMessage('Last name must be 1-50 characters.').bail()
      .matches(NAME_REGEX).withMessage('Last name contains invalid characters.'),
    field('email').isString().trim()
      .isEmail().withMessage('Email must be a valid email address.').bail()
      .isLength({ max: 100 }).withMessage('Email is too long.')
      .normalizeEmail({ gmail_remove_dots: false }),
    field('position').isString().trim()
      .isLength({ min: 2, max: 100 }).withMessage('Position must be 2-100 characters.'),
    field('department').isString().trim()
      .isLength({ min: 2, max: 100 }).withMessage('Department must be 2-100 characters.'),
    field('salary')
      .isFloat({ gt: 0, max: 100000000 }).withMessage('Salary must be a positive number.').bail()
      .toFloat(),
    field('date_of_joining')
      .isISO8601({ strict: true }).withMessage('Date of joining must be a valid date (YYYY-MM-DD).').bail()
      .custom((v) => {
        const d = new Date(v);
        if (d.getFullYear() < 1950) throw new Error('Date of joining is too far in the past.');
        if (d.getTime() > Date.now() + 365 * 24 * 3600 * 1000) throw new Error('Date of joining is too far in the future.');
        return true;
      })
      .toDate(),
  ];
}

const eidParam = param('eid').isMongoId().withMessage('Invalid employee ID.');

const createRules = employeeFieldRules(true);

const updateRules = [
  eidParam,
  ...employeeFieldRules(false),
  body('remove_picture').optional().isIn(['true', 'false', true, false]).withMessage('remove_picture must be true or false.'),
];

const getByIdRules = [eidParam];

const deleteRules = [
  query('eid')
    .exists({ values: 'falsy' }).withMessage('Query parameter eid is required.').bail()
    .isMongoId().withMessage('Invalid employee ID.'),
];

const searchRules = [
  query('department').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 100 }).withMessage('Department search is too long.'),
  query('position').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 100 }).withMessage('Position search is too long.'),
  oneOf(
    [
      query('department').exists({ values: 'falsy' }),
      query('position').exists({ values: 'falsy' }),
    ],
    { message: 'Provide a department and/or position to search.' }
  ),
];

module.exports = { createRules, updateRules, getByIdRules, deleteRules, searchRules };
