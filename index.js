const readline = require('readline');
const automobileCatalog = require('./providers/automobileCatalog');
const fallback = require('./providers/fallback');

function question(prompt) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function getCarData(query) {
  console.log('Using provider: automobileCatalog');
  let data = await automobileCatalog.getCarData(query);
  if (data && data.error) {
    console.log('Using provider: fallback');
    data = await fallback.getCarData(query);
  }
  return data;
}

async function main() {
  const query = await question('Введите марку и модель (например, Audi TT RS): ');
  if (!query) {
    console.log('Модель не найдена');
    return;
  }

  const data = await getCarData(query);
  if (data && data.error && !data['Full Name']) {
    console.log('Модель не найдена');
    return;
  }

  console.log(JSON.stringify(data, null, 2));
}

main();
