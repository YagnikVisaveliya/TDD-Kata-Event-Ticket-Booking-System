export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
}

export const createResponse = <T = unknown>(
  success: boolean,
  message: string,
  data: T
): ApiResponse<T> => {
  return {
    success,
    message,
    data,
  };
};
