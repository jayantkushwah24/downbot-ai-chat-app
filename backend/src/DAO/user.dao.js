import { UserModel } from '../models/user.model.js';

/**
 * Creates a user document.
 *
 * @param {import('../types/user.js').RegisterInput} userData
 * @returns {Promise<import('../types/user.js').User>}
 * @throws {Error} When MongoDB rejects the insert.
 */
export async function createUser(userData) {
  return UserModel.create(userData);
}

/**
 * Finds a user by normalized email.
 *
 * @param {string} email
 * @param {boolean} [includePassword=false]
 * @returns {Promise<import('../types/user.js').User|null>}
 * @throws {Error} When the MongoDB query fails.
 */
export async function findUserByEmail(email, includePassword = false) {
  const query = UserModel.findOne({ email });

  if (includePassword) {
    query.select('+password');
  }

  return query.exec();
}

/**
 * Finds a user by MongoDB identifier without private fields.
 *
 * @param {string|import('mongoose').Types.ObjectId} id
 * @returns {Promise<import('../types/user.js').User|null>}
 * @throws {Error} When the MongoDB query fails.
 */
export async function findUserById(id) {
  return UserModel.findById(id).exec();
}

/**
 * Finds a user and explicitly selects its stored refresh token.
 *
 * @param {string|import('mongoose').Types.ObjectId} id
 * @returns {Promise<import('../types/user.js').User|null>}
 * @throws {Error} When the MongoDB query fails.
 */
export async function findUserByIdWithRefreshToken(id) {
  return UserModel.findById(id).select('+refreshToken').exec();
}

/**
 * Persists a refresh token, optionally only when the previous token still matches.
 *
 * @param {string|import('mongoose').Types.ObjectId} id
 * @param {string} refreshToken
 * @param {string} [expectedRefreshToken]
 * @returns {Promise<import('../types/user.js').User|null>}
 * @throws {Error} When the MongoDB update fails.
 */
export async function updateRefreshToken(id, refreshToken, expectedRefreshToken) {
  const filter = { _id: id };

  if (expectedRefreshToken) {
    filter.refreshToken = expectedRefreshToken;
  }

  return UserModel.findOneAndUpdate(
    filter,
    { $set: { refreshToken } },
    { new: true, runValidators: true }
  )
    .select('+refreshToken')
    .exec();
}

/**
 * Removes the stored refresh token, optionally only when it still matches.
 *
 * @param {string|import('mongoose').Types.ObjectId} id
 * @param {string} [expectedRefreshToken]
 * @returns {Promise<import('../types/user.js').User|null>}
 * @throws {Error} When the MongoDB update fails.
 */
export async function clearRefreshToken(id, expectedRefreshToken) {
  const filter = { _id: id };

  if (expectedRefreshToken) {
    filter.refreshToken = expectedRefreshToken;
  }

  return UserModel.findOneAndUpdate(
    filter,
    { $unset: { refreshToken: 1 } },
    { new: true }
  ).exec();
}
