import 'dotenv/config';

function requiredValue(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is required. Copy .env.example to .env and set its value.`);
  }

  return value;
}

const nodeEnv = requiredValue('NODE_ENV');
const port = Number(requiredValue('PORT'));
const accessTokenSecret = requiredValue('ACCESS_TOKEN_SECRET');
const refreshTokenSecret = requiredValue('REFRESH_TOKEN_SECRET');

if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.');
}

if (accessTokenSecret.length < 32 || refreshTokenSecret.length < 32) {
  throw new Error('Access and refresh token secrets must each contain at least 32 characters.');
}

if (accessTokenSecret === refreshTokenSecret) {
  throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be different.');
}

const groqModel = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';

export const env = Object.freeze({
  PORT: port,
  NODE_ENV: nodeEnv,
  MONGODB_URI: requiredValue('MONGODB_URI'),
  ACCESS_TOKEN_SECRET: accessTokenSecret,
  REFRESH_TOKEN_SECRET: refreshTokenSecret,
  GROQ_API_KEY: process.env.GROQ_API_KEY?.trim() || '',
  GROQ_MODEL: groqModel,
  GROQ_TITLE_MODEL: process.env.GROQ_TITLE_MODEL?.trim() || groqModel
});
