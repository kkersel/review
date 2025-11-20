import { createClient } from '@supabase/supabase-js';
import fs from 'fs/promises';

// Получаем URL и сервисный ключ из переменных окружения
const supabaseUrl = process.env.SUPABASE_URL || 'https://wapjpkgywwdxhqqyvpmp.supabase.co';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndhcGpwa2d5d3dkeGhxcXl2cG1wIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjY0NTQwNywiZXhwIjoyMDc4MjIxNDA3fQ.spwcJ8QNVCX1y2FMBTlpeOIVkXZRtNW2oOmu9l1gfVE';

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function checkDatabaseStructure() {
  console.log('Проверка структуры базы данных...\n');

  // Список таблиц, структуру которых мы хотим получить
  const tables = [
    'users',
    'profiles',
    'locations',
    'courts',
    'bookings',
    'partners'
  ];

  console.log('Получение структуры таблиц из схемы public...\n');

  // Объект для хранения данных из таблиц
  const tableData = {};

  for (const tableName of tables) {
    console.log(`Структура таблицы public.${tableName}:`);
    
    try {
      // Попытаемся получить образец данных из таблицы
      const { data: sample, error: sampleError } = await supabase
        .from(tableName)
        .select('*')
        .limit(10); // Получаем до 10 записей для примера
      
      if (sampleError) {
        console.log(`  ❌ Не удалось получить данные из таблицы:`, sampleError.message);
      } else if (sample && sample.length > 0) {
        console.log(`  Найдено ${sample.length} записей`);
        console.log(`  Структура (на основе образца):`);
        const columns = Object.keys(sample[0]);
        for (const column of columns) {
          console.log(`    - ${column}: ${typeof sample[0][column]}`);
        }
        
        // Сохраняем данные для экспорта в SQL
        tableData[tableName] = {
          structure: columns,
          data: sample
        };
      } else {
        // Если таблица пуста, попробуем получить хотя бы структуру запросом без данных
        const { data: emptyResult, error: emptyError } = await supabase
          .from(tableName)
          .select('*')
          .limit(0);
        
        if (emptyError) {
          console.log(` ❌ Не удалось получить структуру таблицы:`, emptyError.message);
        } else {
          console.log(`  ❌ Таблица пуста`);
        }
      }
    } catch (e) {
      console.log(`  ❌ Ошибка при попытке получить структуру таблицы:`, e.message);
    }
    
    console.log(''); // Пустая строка для разделения
  }

  // Попробуем получить информацию о таблицах auth, используя правильный синтаксис
  console.log('Получение структуры таблиц из схемы auth...\n');
  
  const authTables = ['users', 'profiles'];
  
  for (const tableName of authTables) {
    console.log(`Структура таблицы auth.${tableName}:`);
    
    try {
      // Для таблиц в схеме auth используем специальный путь
      const { data: sample, error: sampleError } = await supabase
        .from(`auth.${tableName}`)
        .select('*')
        .limit(10);
      
      if (sampleError) {
        console.log(` ❌ Не удалось получить данные из таблицы:`, sampleError.message);
      } else if (sample && sample.length > 0) {
        console.log(`  Найдено ${sample.length} записей`);
        console.log(`  Структура (на основе образца):`);
        const columns = Object.keys(sample[0]);
        for (const column of columns) {
          console.log(`    - ${column}: ${typeof sample[0][column]}`);
        }
        
        // Сохраняем данные для экспорта в SQL
        tableData[`auth_${tableName}`] = {
          structure: columns,
          data: sample
        };
      } else {
        console.log(`  ❌ Таблица пуста`);
      }
    } catch (e) {
      console.log(`  ❌ Ошибка при попытке получить структуру таблицы:`, e.message);
    }
    
    console.log(''); // Пустая строка для разделения
  }

  console.log('Проверка структуры базы данных завершена.');

  // Создаем SQL-файл с данными
  console.log('\nСоздание SQL-файла с данными...');
  
  let sqlContent = '-- SQL дамп данных из Supabase базы\n\n';
  
  for (const [tableName, tableInfo] of Object.entries(tableData)) {
    if (tableInfo.data && tableInfo.data.length > 0) {
      sqlContent += `-- Данные для таблицы ${tableName}\n`;
      
      // Создаем INSERT-запросы для каждой записи
      for (const row of tableInfo.data) {
        const columns = tableInfo.structure;
        const values = columns.map(col => {
          const value = row[col];
          if (value === null) {
            return 'NULL';
          } else if (typeof value === 'string') {
            return `'${value.replace(/'/g, "''")}'`; // Экранируем апострофы
          } else if (typeof value === 'boolean' || typeof value === 'number') {
            return value;
          } else if (value instanceof Date) {
            return `'${value.toISOString()}'`;
          } else {
            // Для объектов и массивов преобразуем в JSON строку
            return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
          }
        });
        
        sqlContent += `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${values.join(', ')});\n`;
      }
      
      sqlContent += '\n';
    }
  }
  
  try {
    await fs.writeFile('supabase_data.sql', sqlContent);
    console.log('SQL-файл успешно создан: supabase_data.sql');
  } catch (err) {
    console.error('Ошибка при создании SQL-файла:', err);
  }
}

// Выполняем проверку
checkDatabaseStructure().catch(console.error);