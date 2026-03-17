const pool = require('./db');

const initSQL = `
DROP TABLE IF EXISTS batch_step_execution CASCADE;
DROP TABLE IF EXISTS batch_ingredients CASCADE;
DROP TABLE IF EXISTS batch_logs CASCADE;
DROP TABLE IF EXISTS recipe_steps CASCADE;
DROP TABLE IF EXISTS batches CASCADE;
DROP TABLE IF EXISTS recipe_ingredients CASCADE;
DROP TABLE IF EXISTS ingredients CASCADE;
DROP TABLE IF EXISTS recipes CASCADE;

CREATE TABLE recipes (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  base_quantity INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ingredients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  unit VARCHAR(50) NOT NULL
);

CREATE TABLE recipe_ingredients (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
  ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity FLOAT NOT NULL,
  CONSTRAINT unique_recipe_ingredient UNIQUE(recipe_id, ingredient_id)
);

CREATE TABLE recipe_steps (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL,
  instruction TEXT NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE SET NULL,
  expected_quantity FLOAT,
  expected_unit VARCHAR(50),
  duration_seconds INTEGER,
  temperature FLOAT,
  CONSTRAINT unique_recipe_step UNIQUE(recipe_id, step_number)
);

CREATE TABLE batches (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
  target_quantity INTEGER NOT NULL,
  status VARCHAR(50) DEFAULT 'IN_PROGRESS',
  current_step INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE batch_ingredients (
  id SERIAL PRIMARY KEY,
  batch_id INTEGER REFERENCES batches(id) ON DELETE CASCADE,
  ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE CASCADE,
  expected_quantity FLOAT NOT NULL
);

CREATE TABLE batch_step_execution (
  id SERIAL PRIMARY KEY,
  batch_id INTEGER REFERENCES batches(id) ON DELETE CASCADE,
  step_id INTEGER REFERENCES recipe_steps(id) ON DELETE CASCADE,
  step_number INTEGER,
  ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE SET NULL,
  expected_quantity FLOAT,
  actual_quantity FLOAT,
  deviation_percentage FLOAT,
  status VARCHAR(20),
  action_taken TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_batches_recipe ON batches(recipe_id);
CREATE INDEX idx_bse_batch ON batch_step_execution(batch_id);
CREATE INDEX idx_bse_step ON batch_step_execution(step_number);

-- Sample Data
INSERT INTO recipes (name, description, base_quantity) VALUES ('Artisan Bread', 'Soft and moist artisan bread', 1);
INSERT INTO ingredients (name, unit) VALUES ('Flour', 'kg'), ('Water', 'L'), ('Salt', 'g'), ('Yeast', 'g');
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity) VALUES 
  (1, 1, 1), 
  (1, 2, 0.6), 
  (1, 3, 20), 
  (1, 4, 10);

INSERT INTO recipe_steps (recipe_id, step_number, instruction, action_type, ingredient_id, expected_quantity, expected_unit, duration_seconds, temperature) VALUES
  (1, 1, 'Weigh and add the flour into the mixing bowl.', 'ADD_INGREDIENT', 1, 1, 'kg', NULL, NULL),
  (1, 2, 'Add the water to the flour.', 'ADD_INGREDIENT', 2, 0.6, 'L', NULL, NULL),
  (1, 3, 'Mix flour and water gently until combined.', 'MIX', NULL, NULL, NULL, 600, NULL),
  (1, 4, 'Add salt and yeast to the mixture.', 'ADD_INGREDIENT', 3, 20, 'g', NULL, NULL),
  (1, 5, 'Knead the dough for at least 10 minutes.', 'MIX', NULL, NULL, NULL, 600, NULL),
  (1, 6, 'Bake at 220C until crust is golden brown.', 'HEAT', NULL, NULL, NULL, 1800, 220);
`;

async function initDatabase() {
  try {
    console.log('🔧 Initializing SmartChef database with Step-Driven Workflow schema...');
    await pool.query(initSQL);
    console.log('✅ Database initialized successfully.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Database init failed:', err.message);
    process.exit(1);
  }
}

initDatabase();
