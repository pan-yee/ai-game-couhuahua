'use strict';
const { createRuntime } = require('./runtime');
const api = typeof tt !== 'undefined' ? tt : (typeof wx !== 'undefined' ? wx : {});
createRuntime(api, {
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id)
});
