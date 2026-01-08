import { Test } from '@nestjs/testing';
import { UsersService } from './users.service';
import { UsersRepository } from './repositories/users.repository';

describe('UsersService', () => {
  let service: UsersService;

  const repoMock = {
    normalizeEmail: (e: string) => e.trim().toLowerCase(),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ id: '1', ...x, createdAt: new Date(), updatedAt: new Date() })),
    list: jest.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
    findById: jest.fn(),
    findByIdWithPassword: jest.fn(),
    updateWhere: jest.fn(),
    softDelete: jest.fn(async () => ({ deleted: true })),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: repoMock },
      ],
    }).compile();

    service = moduleRef.get(UsersService);
    jest.clearAllMocks();
  });

  it('creates user (sanity)', async () => {
    const res = await service.create({
      name: 'Nasim',
      email: 'NASIM@Example.com',
      password: 'supersecure1234',
    });

    expect(res).toHaveProperty('id');
    expect(res.email).toBe('nasim@example.com');
  });
});
