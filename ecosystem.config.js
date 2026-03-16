module.exports = {
  apps: [
    {
      name: "job-hunter-bot",
      script: "src/server.js",
      cwd: ".",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
