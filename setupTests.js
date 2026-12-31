// setupTests.js
import '@testing-library/jest-dom';
import { jest } from '@jest/globals';  // ← ключевая строка

// jsdom не имеет fetch — заглушка, чтобы тесты не падали
if (!global.fetch) {
  global.fetch = jest.fn(() =>
    Promise.reject(new Error("fetch не замокан в этом тесте"))
  );
}