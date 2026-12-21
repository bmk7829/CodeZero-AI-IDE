import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function validateObjectId(paramName = 'id') {
  return function objectIdMiddleware(req, _res, next) {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid ${paramName} format`, 'INVALID_ID'));
    }
    return next();
  };
}
