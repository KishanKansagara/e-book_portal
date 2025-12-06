/**
 * @param {number} page 
 * @param {number} limit 
 * @param {number} total 
 * @returns {Object} 
 */
const createPagination = (page, limit, total) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    page,
    limit,
    total,
    pages: totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
    nextPage: page < totalPages ? page + 1 : null,
    prevPage: page > 1 ? page - 1 : null
  };
};

/**
 * @param {Object} query 
 * @param {number} defaultLimit 
 * @param {number} maxLimit 
 * @returns {Object} 
 */
const parsePaginationQuery = (query, defaultLimit = 10, maxLimit = 50) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;
  
  return { page, limit, skip };
};

module.exports = { createPagination, parsePaginationQuery };

