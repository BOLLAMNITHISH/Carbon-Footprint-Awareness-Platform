const express = require('express');

jest.mock('express', () => {
  const mockApp = {
    use: jest.fn(),
    get: jest.fn(),
    listen: jest.fn((port, cb) => cb && cb())
  };
  const mockExpress = jest.fn(() => mockApp);
  mockExpress.static = jest.fn((p) => `static:${p}`);
  return mockExpress;
});

describe('TerraTrace AI Server Startup', () => {
  let originalEnvPort;

  beforeAll(() => {
    originalEnvPort = process.env.PORT;
    process.env.PORT = '9999';
  });

  afterAll(() => {
    process.env.PORT = originalEnvPort;
  });

  test('Server registers middleware and listens on process.env.PORT', () => {
    // Requiring server.js will trigger the code execution
    require('../server');
    const app = express();

    expect(app.use).toHaveBeenCalled();
    expect(app.get).toHaveBeenCalledWith('*', expect.any(Function));
    expect(app.listen).toHaveBeenCalledWith('9999', expect.any(Function));
  });
});
