import request from 'supertest';

import { APP_URL } from '../../utils/constants';

describe('Users Module (e2e)', () => {
  const app = APP_URL;
  let createdUserId: number;

  const createUserDto = {
    name: 'E2E Test User',
    phone: '+919999999999',
    dob: 946684800,
    location: 'Delhi, India',
    email: `e2e-user-${Date.now()}@example.com`,
    password: 'Secret@123',
    role: { id: 2 },
  };

  describe('POST /api/v1/users', () => {
    it('should create a new user', async () => {
      const response = await request(app)
        .post('/api/v1/users')
        .send(createUserDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name', createUserDto.name);
      expect(response.body).toHaveProperty('email', createUserDto.email);
      expect(response.body).toHaveProperty('phone', createUserDto.phone);
      expect(response.body).toHaveProperty('dob', createUserDto.dob);
      expect(response.body).toHaveProperty('location', createUserDto.location);
      expect(response.body).not.toHaveProperty('password');
      createdUserId = response.body.id;
    });

    it('should return 409 when creating user with existing email', async () => {
      await request(app)
        .post('/api/v1/users')
        .send(createUserDto)
        .expect(409);
    });

    it('should return 422 when name is missing', async () => {
      const { name, ...dtoWithoutName } = createUserDto;
      await request(app)
        .post('/api/v1/users')
        .send({ ...dtoWithoutName, email: `no-name-${Date.now()}@example.com` })
        .expect(422);
    });

    it('should return 422 when email is invalid', async () => {
      await request(app)
        .post('/api/v1/users')
        .send({ ...createUserDto, email: 'invalid-email' })
        .expect(422);
    });

    it('should return 422 when password is too short', async () => {
      await request(app)
        .post('/api/v1/users')
        .send({ ...createUserDto, email: `short-${Date.now()}@example.com`, password: '123' })
        .expect(422);
    });

    it('should create user with only required fields', async () => {
      const minimalDto = {
        name: 'Minimal User',
        email: `minimal-${Date.now()}@example.com`,
        password: 'Secret@123',
      };

      const response = await request(app)
        .post('/api/v1/users')
        .send(minimalDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name', minimalDto.name);
      expect(response.body).toHaveProperty('email', minimalDto.email);
    });
  });

  describe('GET /api/v1/users', () => {
    it('should return paginated list of users', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('hasNextPage');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should respect pagination parameters', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .query({ page: 1, limit: 2 })
        .expect(200);

      expect(response.body.data.length).toBeLessThanOrEqual(2);
    });

    it('should cap limit at 50', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .query({ page: 1, limit: 100 })
        .expect(200);

      // Even if 100 is requested, it should be capped at 50
      expect(response.body.data.length).toBeLessThanOrEqual(50);
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('should return a user by id', async () => {
      const response = await request(app)
        .get(`/api/v1/users/${createdUserId}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', createdUserId);
      expect(response.body).toHaveProperty('name', createUserDto.name);
      expect(response.body).toHaveProperty('email', createUserDto.email);
      expect(response.body).not.toHaveProperty('password');
    });

    it('should return 404 for non-existent user', async () => {
      await request(app)
        .get('/api/v1/users/99999')
        .expect(404);
    });
  });

  describe('PATCH /api/v1/users/:id', () => {
    it('should update user name', async () => {
      const response = await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ name: 'Updated Name' })
        .expect(200);

      expect(response.body).toHaveProperty('name', 'Updated Name');
      expect(response.body).toHaveProperty('id', createdUserId);
    });

    it('should update user phone', async () => {
      const response = await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ phone: '+918888888888' })
        .expect(200);

      expect(response.body).toHaveProperty('phone', '+918888888888');
    });

    it('should update user location', async () => {
      const response = await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ location: 'Bangalore, India' })
        .expect(200);

      expect(response.body).toHaveProperty('location', 'Bangalore, India');
    });

    it('should update user email', async () => {
      const newEmail = `updated-${Date.now()}@example.com`;
      const response = await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ email: newEmail })
        .expect(200);

      expect(response.body).toHaveProperty('email', newEmail);
    });

    it('should return 409 when updating email to existing one', async () => {
      // Create another user first
      const anotherUser = await request(app)
        .post('/api/v1/users')
        .send({
          name: 'Another User',
          email: `another-${Date.now()}@example.com`,
          password: 'Secret@123',
        })
        .expect(201);

      // Try to update our user's email to the other user's email
      await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ email: anotherUser.body.email })
        .expect(409);
    });

    it('should return 404 when updating non-existent user', async () => {
      await request(app)
        .patch('/api/v1/users/99999')
        .send({ name: 'Ghost' })
        .expect(404);
    });

    it('should return 422 when email is invalid', async () => {
      await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ email: 'not-an-email' })
        .expect(422);
    });

    it('should return 422 when password is too short', async () => {
      await request(app)
        .patch(`/api/v1/users/${createdUserId}`)
        .send({ password: '123' })
        .expect(422);
    });
  });

  describe('DELETE /api/v1/users/:id', () => {
    it('should delete a user', async () => {
      await request(app)
        .delete(`/api/v1/users/${createdUserId}`)
        .expect(204);
    });

    it('should return 404 when deleting already deleted user', async () => {
      await request(app)
        .delete(`/api/v1/users/${createdUserId}`)
        .expect(404);
    });

    it('should return 404 for non-existent user', async () => {
      await request(app)
        .delete('/api/v1/users/99999')
        .expect(404);
    });
  });
});
