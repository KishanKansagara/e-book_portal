# E-Book Portal API

A comprehensive backend API for an online e-book portal built with Node.js, Express.js, MongoDB, and JWT authentication.

## Features

### User Authentication
- User registration (Reader & Author roles)
- JWT-based authentication
- Profile management
- Password updates

### Books Management
- Full CRUD operations for books
- Draft/Published status workflow
- Book discovery (popular, top-rated, featured)
- Text search and filtering
- Pagination support

### Categories
- Category CRUD (Admin only)
- Browse books by category
- Slug-based URLs

### Comments & Ratings
- Leave comments and ratings on books
- **Author moderation workflow** - Comments and ratings require author approval before being visible
- Reply to comments
- Rating distribution analytics

## Tech Stack

- **Framework**: Express.js
- **Database**: MongoDB
- **ODM**: Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: express-validator

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. Configure your environment variables:
   ```env
   PORT=3000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/ebook_portal
   JWT_SECRET=your_secret_key
   JWT_EXPIRE=7d
   ```

5. Start MongoDB server

6. Run the application:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## API Endpoints

### Authentication


| POST | `/api/auth/register` | Register a new user | Public |
| POST | `/api/auth/login` | Login user | Public |
| GET | `/api/auth/me` | Get current user | Private |
| PUT | `/api/auth/profile` | Update profile | Private |
| PUT | `/api/auth/password` | Update password | Private |
| GET | `/api/auth/author/:id` | Get author profile | Public |

### Categories


| GET | `/api/categories` | Get all categories | Public |
| GET | `/api/categories/:id` | Get single category | Public |
| GET | `/api/categories/slug/:slug` | Get category by slug | Public |
| GET | `/api/categories/:id/books` | Get books in category | Public |
| POST | `/api/categories` | Create category | Admin |
| PUT | `/api/categories/:id` | Update category | Admin |
| DELETE | `/api/categories/:id` | Delete category | Admin |

### Books


| GET | `/api/books` | Get all published books | Public |
| GET | `/api/books/popular` | Get popular books | Public |
| GET | `/api/books/top-rated` | Get top rated books | Public |
| GET | `/api/books/featured` | Get featured books | Public |
| GET | `/api/books/:identifier` | Get book by ID or slug | Public |
| GET | `/api/books/:id/chapters` | Get book chapters | Public |
| GET | `/api/books/:bookId/chapters/:chapterId` | Get single chapter | Public |
| GET | `/api/books/my-books` | Get author's books | Author |
| POST | `/api/books` | Create book | Author |
| PUT | `/api/books/:id` | Update book | Author (owner) |
| PUT | `/api/books/:id/publish` | Publish book | Author (owner) |
| PUT | `/api/books/:id/unpublish` | Unpublish book | Author (owner) |
| DELETE | `/api/books/:id` | Delete book | Author (owner) |
| POST | `/api/books/:id/chapters` | Add chapter | Author (owner) |
| PUT | `/api/books/:bookId/chapters/:chapterId` | Update chapter | Author (owner) |
| DELETE | `/api/books/:bookId/chapters/:chapterId` | Delete chapter | Author (owner) |

### Comments

| GET | `/api/books/:bookId/comments` | Get approved comments | Public |
| POST | `/api/books/:bookId/comments` | Add comment | Private |
| PUT | `/api/comments/:id` | Update own comment | Private |
| DELETE | `/api/comments/:id` | Delete own comment | Private |
| GET | `/api/comments/pending` | Get pending comments | Author |
| GET | `/api/comments/my-books` | Get all comments | Author |
| PUT | `/api/comments/:id/approve` | Approve comment | Author |
| PUT | `/api/comments/:id/reject` | Reject comment | Author |

### Ratings


| GET | `/api/books/:bookId/ratings` | Get approved ratings | Public |
| GET | `/api/books/:bookId/ratings/my-rating` | Get user's rating | Private |
| POST | `/api/books/:bookId/ratings` | Add/update rating | Private |
| DELETE | `/api/books/:bookId/ratings` | Delete own rating | Private |
| GET | `/api/ratings/pending` | Get pending ratings | Author |
| GET | `/api/ratings/my-books` | Get all ratings | Author |
| PUT | `/api/ratings/:id/approve` | Approve rating | Author |
| PUT | `/api/ratings/:id/reject` | Reject rating | Author |

## User Roles

### Reader
- Register and login
- Browse and read published books
- Leave comments and ratings (require author approval)
- View approved comments and ratings

### Author
- All reader permissions
- Create, edit, delete own books
- Save books as drafts
- Publish/unpublish books
- Manage chapters
- **Moderate comments and ratings** on own books

### Admin
- All author permissions
- Manage categories (CRUD)
- Access all resources

## Comment Moderation Workflow

1. Reader leaves a comment/rating on a book
2. Comment/rating is saved with `status: 'pending'`
3. Author sees pending comments/ratings in their moderation queue
4. Author approves or rejects each comment/rating
5. Only approved comments/ratings are visible to the public

## Query Parameters

### Books List
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 50)
- `sort` - Sort order: `newest`, `popular`, `rating`, or field name with `-` prefix for descending
- `category` - Filter by category ID or slug
- `search` - Text search in title, description, tags
- `minRating` - Minimum average rating
- `author` - Filter by author ID
- `featured` - Set to `true` for featured books only
- `language` - Filter by language

## Error Responses

```json
{
  "success": false,
  "message": "Error message here",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email"
    }
  ]
}
```

## License

ISC

