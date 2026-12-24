const idParam = (name = 'id', description = 'MongoDB ObjectId') => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string' },
});

const jsonError = (description) => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ErrorResponse' },
    },
  },
});

const okResponse = (description = 'Success') => ({
  description,
  content: {
    'application/json': {
      schema: { type: 'object', properties: { ok: { type: 'boolean', example: true } } },
    },
  },
});

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'ChronoGate API',
    version: '1.0.0',
    description: 'REST API for ChronoGate – Time-Based Access Window System.',
  },
  servers: [
    { url: '/', description: 'Current server' },
    { url: 'http://localhost:5000', description: 'Local development server' },
  ],
  tags: [
    { name: 'Health', description: 'Service health check' },
    { name: 'Auth', description: 'Registration, login, logout, and session' },
    { name: 'Users', description: 'User management (admin and self)' },
    { name: 'Access Windows', description: 'Time-based access window management' },
    { name: 'Resources', description: 'Protected resource access checks' },
    { name: 'Logs', description: 'Access audit logs' },
    { name: 'History', description: 'Access window request/change history' },
    { name: 'Dashboard', description: 'Role-specific dashboard metrics' },
    { name: 'Notifications', description: 'User notifications' },
    { name: 'Events', description: 'Real-time Server-Sent Events (SSE)' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
        description: 'JWT stored in httpOnly cookie after login/register.',
      },
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          ok: { type: 'boolean', example: false },
          error: { type: 'string', example: 'Resource not found.' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['fullName', 'email', 'password'],
        properties: {
          fullName: { type: 'string', minLength: 2, maxLength: 100, example: 'Jane Doe' },
          email: { type: 'string', format: 'email', example: 'jane@example.com' },
          password: { type: 'string', minLength: 6, example: 'secret123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['password'],
        properties: {
          identifier: { type: 'string', example: 'jane@example.com' },
          email: { type: 'string', format: 'email', example: 'jane@example.com' },
          password: { type: 'string', example: 'secret123' },
        },
      },
      AccessWindowInput: {
        type: 'object',
        required: ['userId', 'startTime', 'endTime', 'description'],
        properties: {
          userId: { type: 'string', example: '65f0a1b2c3d4e5f6a7b8c9d0' },
          startTime: { type: 'string', format: 'date-time', example: '2026-12-25T09:00:00.000Z' },
          endTime: { type: 'string', format: 'date-time', example: '2026-12-25T11:00:00.000Z' },
          description: { type: 'string', example: 'Scheduled maintenance window' },
        },
      },
      UpdateUserInput: {
        type: 'object',
        properties: {
          fullName: { type: 'string', minLength: 2, maxLength: 100 },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['USER', 'ADMIN'] },
          accountStatus: { type: 'string', enum: ['ACTIVE', 'SUSPENDED', 'INACTIVE'] },
        },
      },
      UpdateUserStatusInput: {
        type: 'object',
        required: ['accountStatus'],
        properties: {
          accountStatus: { type: 'string', enum: ['ACTIVE', 'SUSPENDED', 'INACTIVE'] },
        },
      },
    },
  },
  security: [{ cookieAuth: [] }, { bearerAuth: [] }],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        security: [],
        responses: {
          200: okResponse('Service is healthy'),
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } },
        },
        responses: {
          201: okResponse('User registered and JWT cookie set'),
          400: jsonError('Validation error'),
          409: jsonError('Email already registered'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive JWT cookie',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } },
        },
        responses: {
          200: okResponse('Login successful'),
          400: jsonError('Validation error'),
          401: jsonError('Invalid credentials'),
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Log out and clear JWT cookie',
        responses: { 200: okResponse('Logged out') },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user',
        responses: {
          200: okResponse('Current user profile'),
          401: jsonError('Unauthorized'),
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List all users (ADMIN)',
        responses: {
          200: okResponse('List of users'),
          401: jsonError('Unauthorized'),
          403: jsonError('Admin access required'),
        },
      },
    },
    '/api/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get a user by ID',
        parameters: [idParam('id', 'User ObjectId')],
        responses: {
          200: okResponse('User details'),
          400: jsonError('Invalid user ID'),
          404: jsonError('User not found'),
        },
      },
      patch: {
        tags: ['Users'],
        summary: 'Update a user',
        parameters: [idParam('id', 'User ObjectId')],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateUserInput' } } },
        },
        responses: {
          200: okResponse('User updated'),
          400: jsonError('Validation error'),
          404: jsonError('User not found'),
        },
      },
    },
    '/api/users/{id}/status': {
      patch: {
        tags: ['Users'],
        summary: 'Update a user account status (ADMIN)',
        parameters: [idParam('id', 'User ObjectId')],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateUserStatusInput' } } },
        },
        responses: {
          200: okResponse('User status updated'),
          400: jsonError('Validation error'),
          403: jsonError('Admin access required'),
          404: jsonError('User not found'),
        },
      },
    },
    '/api/access': {
      get: {
        tags: ['Access Windows'],
        summary: 'List all access windows (ADMIN)',
        responses: {
          200: okResponse('List of access windows'),
          403: jsonError('Admin access required'),
        },
      },
      post: {
        tags: ['Access Windows'],
        summary: 'Create an access window (ADMIN)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/AccessWindowInput' } } },
        },
        responses: {
          201: okResponse('Access window created'),
          400: jsonError('Validation error'),
          403: jsonError('Admin access required'),
          404: jsonError('Target user not found'),
        },
      },
    },
    '/api/access/my': {
      get: {
        tags: ['Access Windows'],
        summary: 'Get current user access windows',
        responses: { 200: okResponse('User access windows') },
      },
    },
    '/api/access/status': {
      get: {
        tags: ['Access Windows'],
        summary: 'Get current user real-time access status',
        responses: { 200: okResponse('Access status evaluation') },
      },
    },
    '/api/access/{id}': {
      get: {
        tags: ['Access Windows'],
        summary: 'Get an access window by ID',
        parameters: [idParam('id', 'Access window ObjectId')],
        responses: {
          200: okResponse('Access window details'),
          400: jsonError('Invalid access window ID'),
          403: jsonError('Forbidden'),
          404: jsonError('Access window not found'),
        },
      },
      put: {
        tags: ['Access Windows'],
        summary: 'Update an access window (ADMIN)',
        parameters: [idParam('id', 'Access window ObjectId')],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/AccessWindowInput' } } },
        },
        responses: {
          200: okResponse('Access window updated'),
          400: jsonError('Validation error'),
          403: jsonError('Admin access required'),
          404: jsonError('Access window not found'),
        },
      },
      delete: {
        tags: ['Access Windows'],
        summary: 'Delete an access window (ADMIN)',
        parameters: [idParam('id', 'Access window ObjectId')],
        responses: {
          200: okResponse('Access window deleted'),
          400: jsonError('Invalid access window ID'),
          403: jsonError('Admin access required'),
          404: jsonError('Access window not found'),
        },
      },
    },
    '/api/access/{id}/revoke': {
      patch: {
        tags: ['Access Windows'],
        summary: 'Revoke an access window immediately (ADMIN)',
        parameters: [idParam('id', 'Access window ObjectId')],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { reason: { type: 'string', example: 'Permission revoked by administrator' } },
              },
            },
          },
        },
        responses: {
          200: okResponse('Access window revoked'),
          400: jsonError('Invalid ID or already revoked'),
          403: jsonError('Admin access required'),
          404: jsonError('Access window not found'),
        },
      },
    },
    '/api/resources': {
      get: {
        tags: ['Resources'],
        summary: 'List protected resources',
        responses: { 200: okResponse('Protected resources list') },
      },
    },
    '/api/resources/{id}': {
      get: {
        tags: ['Resources'],
        summary: 'Access a protected resource by ID',
        parameters: [
          idParam('id', 'Resource ID (e.g. res-dashboard, res-documents, res-reports, res-files)'),
        ],
        responses: {
          200: okResponse('Protected resource payload'),
          403: jsonError('Access denied outside active time window'),
          404: jsonError('Protected resource not found'),
        },
      },
    },
    '/api/logs': {
      get: {
        tags: ['Logs'],
        summary: 'List all access audit logs (ADMIN)',
        responses: {
          200: okResponse('Audit logs list'),
          403: jsonError('Admin access required'),
        },
      },
    },
    '/api/logs/my': {
      get: {
        tags: ['Logs'],
        summary: 'List current user access audit logs',
        responses: { 200: okResponse('User audit logs list') },
      },
    },
    '/api/history': {
      get: {
        tags: ['History'],
        summary: 'List access window change history',
        responses: { 200: okResponse('History entries') },
      },
    },
    '/api/history/{userId}': {
      get: {
        tags: ['History'],
        summary: 'List access window history for a specific user',
        parameters: [idParam('userId', 'User ObjectId')],
        responses: {
          200: okResponse('User history entries'),
          400: jsonError('Invalid user ID'),
        },
      },
    },
    '/api/dashboard/admin': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get admin dashboard metrics (ADMIN)',
        responses: {
          200: okResponse('Admin dashboard summary'),
          403: jsonError('Admin access required'),
        },
      },
    },
    '/api/dashboard/user': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get user dashboard metrics',
        responses: { 200: okResponse('User dashboard summary') },
      },
    },
    '/api/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List current user notifications',
        responses: { 200: okResponse('Notifications list') },
      },
    },
    '/api/notifications/read-all': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark all notifications as read',
        responses: { 200: okResponse('All notifications marked read') },
      },
    },
    '/api/notifications/{id}/read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark a notification as read',
        parameters: [idParam('id', 'Notification ObjectId')],
        responses: {
          200: okResponse('Notification marked read'),
          400: jsonError('Invalid notification ID'),
          404: jsonError('Notification not found'),
        },
      },
    },
    '/api/events': {
      get: {
        tags: ['Events'],
        summary: 'Subscribe to real-time access events (SSE)',
        responses: {
          200: {
            description: 'Server-Sent Events stream',
            content: { 'text/event-stream': { schema: { type: 'string' } } },
          },
          401: jsonError('Unauthorized'),
        },
      },
    },
  },
};
