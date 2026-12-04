process.env.LOCAL_EPHEMERAL = '1';
process.env.LOCAL_PORT = '5174';
process.env.LOCAL_API_PORT = '4319';
await import('./local-dev');
