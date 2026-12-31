// Static file server for the EDÍTO family site.
// All files are plain assets; there is no server-side logic.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  }
};
