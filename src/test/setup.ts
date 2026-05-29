import '@testing-library/jest-dom/vitest';

class TestDataTransfer {
  private readonly filesList: File[] = [];

  items = {
    add: (file: File) => {
      this.filesList.push(file);
    }
  };

  get files() {
    return this.filesList;
  }
}

Object.defineProperty(window, 'DataTransfer', {
  writable: true,
  value: TestDataTransfer
});
