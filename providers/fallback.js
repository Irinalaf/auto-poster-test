function normalize(val) {
  if (!val || typeof val !== 'string') return 'N/A';
  const s = val.replace(/\s+/g, ' ').trim();
  return s || 'N/A';
}

function parseByLabel(html, labels) {
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<th[^>]*>\\s*${escaped}[^<]*</th>\\s*<td[^>]*>([\\s\\S]*?)</td>`, 'i');
    const m = html.match(re);
    if (m) {
      const v = m[1].replace(/<[^>]+>/g, '').trim();
      if (v) return normalize(v);
    }
  }
  return 'N/A';
}

function parseByRegex(html, patterns) {
  for (const { regex, format } of patterns) {
    const m = html.match(regex);
    if (m && m[1]) {
      const v = format ? format(m[1]) : m[1].trim();
      if (v) return normalize(v);
    }
  }
  return 'N/A';
}

async function getCarData(query) {
  const result = {
    'Full Name': query || 'N/A',
    'Years': 'N/A',
    'Engine': 'N/A',
    'Power': 'N/A',
    'Torque': 'N/A',
    'Weight': 'N/A',
    '0-100 km/h': 'N/A',
    'Top speed': 'N/A',
    'Country': 'N/A'
  };

  if (!query || !query.trim()) return result;

  const title = query.trim().replace(/\s+/g, '_');
  const url = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title);

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CarDataBot/1.0)' },
      signal: AbortSignal.timeout(10000)
    });
    const html = await res.text();

    result['Full Name'] = query;

    result['Years'] = parseByLabel(html, ['Production', 'Model years', 'Assembly']);
    if (result['Years'] === 'N/A') {
      const yearsMatch = html.match(/(\d{4})\s*[-–]\s*(\d{4})/);
      if (yearsMatch) result['Years'] = yearsMatch[1] + '-' + yearsMatch[2];
    }

    result['Engine'] = parseByLabel(html, ['Engine', 'Displacement']);
    if (result['Engine'] === 'N/A') {
      const engMatch = html.match(/(\d+\.?\d*)\s*[Ll](?:itre)?[^<]*inline[^<]*five/i) ||
        html.match(/(\d+\.?\d*)\s*[Ll](?:itre)?[^<]*[Tt]urbo/i);
      if (engMatch) result['Engine'] = engMatch[1] + ' L';
    }

    result['Power'] = parseByLabel(html, ['Power', 'Horsepower']);
    if (result['Power'] === 'N/A') {
      const powerMatch = html.match(/(\d+)\s*(?:PS|hp|kW)/i);
      if (powerMatch) result['Power'] = powerMatch[1] + ' PS';
    }

    result['Torque'] = parseByLabel(html, ['Torque']);
    if (result['Torque'] === 'N/A') {
      const torqueMatch = html.match(/(\d+)\s*N⋅?m/i) || html.match(/(\d+)\s*Nm/i);
      if (torqueMatch) result['Torque'] = torqueMatch[1] + ' Nm';
    }

    result['Weight'] = parseByLabel(html, ['Curb weight', 'Weight']);
    if (result['Weight'] === 'N/A') {
      const weightMatch = html.match(/(\d{3,4})\s*kg/i);
      if (weightMatch) result['Weight'] = weightMatch[1] + ' kg';
    }

    result['0-100 km/h'] = parseByLabel(html, ['0-100 km/h', '0–100 km/h', 'Acceleration']);
    if (result['0-100 km/h'] === 'N/A') {
      const accelMatch = html.match(/(?:0[-–]100\s*km\/h[^.]*?|0[-–]62\s*mph[^.]*?)(\d+\.?\d*)\s*sec/i) ||
        html.match(/(\d+\.?\d*)\s*sec[^<]*0[-–]100/i);
      if (accelMatch) result['0-100 km/h'] = accelMatch[1] + ' sec';
    }

    result['Top speed'] = parseByLabel(html, ['Top speed']);
    if (result['Top speed'] === 'N/A') {
      const speedMatch = html.match(/(\d{3})\s*km\/h/i);
      if (speedMatch) result['Top speed'] = speedMatch[1] + ' km/h';
    }

    result['Country'] = parseByLabel(html, ['Assembly', 'Manufacturer', 'Origin']);
    if (result['Country'] === 'N/A') {
      if (html.includes('Germany') || html.includes('Ingolstadt') || html.includes('Neckarsulm')) result['Country'] = 'Germany';
      if (html.includes('Audi') && !result['Country']) result['Country'] = 'Germany';
    }
  } catch (e) {
    result['Full Name'] = query;
  }

  return result;
}

module.exports = { getCarData };
