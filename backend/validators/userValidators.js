const { body } = require('express-validator');

// Password rule (mirrored in the frontend): 8-64 chars, at least one letter and one number.
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

const signupRules = [
  body('username')
    .exists({ values: 'falsy' }).withMessage('Username is required.').bail()
    .isString().trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters.').bail()
    .matches(/^[A-Za-z0-9_.]+$/).withMessage('Username may only contain letters, numbers, "_" and ".".'),
  body('email')
    .exists({ values: 'falsy' }).withMessage('Email is required.').bail()
    .isString().trim()
    .isEmail().withMessage('Email must be a valid email address.').bail()
    .isLength({ max: 100 }).withMessage('Email is too long.')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .exists({ values: 'falsy' }).withMessage('Password is required.').bail()
    .isString()
    .matches(PASSWORD_REGEX).withMessage('Password must be 8-64 characters and include at least one letter and one number.'),
];

const loginRules = [
  body('password')
    .exists({ values: 'falsy' }).withMessage('Password is required.').bail()
    .isString().isLength({ max: 128 }),
  body('username').optional({ values: 'falsy' }).isString().trim().isLength({ max: 100 }),
  body('email').optional({ values: 'falsy' }).isString().trim().isLength({ max: 100 }),
  body().custom((value) => {
    if (!value || (!value.username && !value.email)) {
      throw new Error('Username or email is required.');
    }
    return true;
  }),
];

module.exports = { signupRules, loginRules, PASSWORD_REGEX };
