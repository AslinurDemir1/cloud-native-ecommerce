const TARGET = process.env.TARGET || 'http://localhost:8080';
const REQUESTS = parseInt(process.env.REQUESTS || '100', 10);

async function run() {
  const instances = new Map();
  let errors = 0;

  console.log(`Load test: ${REQUESTS} istek → ${TARGET}/api/info\n`);

  for (let i = 0; i < REQUESTS; i++) {
    try {
      const res = await fetch(`${TARGET}/api/info`);
      const data = await res.json();
      instances.set(data.instance, (instances.get(data.instance) || 0) + 1);
    } catch {
      errors++;
    }
  }

  console.log('Instance dağılımı (Load Balancer kanıtı):');
  for (const [instance, count] of instances) {
    const bar = '#'.repeat(Math.round((count / REQUESTS) * 40));
    console.log(`  ${instance.padEnd(12)} ${String(count).padStart(4)} ${bar}`);
  }
  if (errors) console.log(`\nHatalar: ${errors}`);
}

run();
