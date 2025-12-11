const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const PORT = 4000;

// строка подключения к MongoDB берётся из переменной окружения
const MONGO_URL =
  process.env.MONGO_URL ||
  'mongodb://todo-user:todo-pass@mongo-service:27017/tododb?authSource=admin';

app.use(express.json());

let todosCollection; // сюда положим коллекцию после подключения

async function connectToMongo() {
  try {
    const client = new MongoClient(MONGO_URL);
    await client.connect();
    const db = client.db('tododb');
    todosCollection = db.collection('todos');
    console.log('Connected to MongoDB');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`TODO API is running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
}

connectToMongo();

// ------- Маршруты --------

// GET /todos: все задачи
app.get('/todos', async (req, res) => {
  try {
    const todos = await todosCollection.find({}).toArray();
    res.json(todos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /todos/:id: одна задача по id
app.get('/todos/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const todo = await todosCollection.findOne({ _id: new ObjectId(id) });
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    res.json(todo);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid id' });
  }
});

// POST /todos: создать задачу
app.post('/todos', async (req, res) => {
  try {
    const { title, completed = false } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const result = await todosCollection.insertOne({ title, completed });
    const todo = await todosCollection.findOne({ _id: result.insertedId });
    res.status(201).json(todo);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /todos/:id: обновить задачу
app.put('/todos/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { title, completed } = req.body;

    const update = {};
    if (title !== undefined) update.title = title;
    if (completed !== undefined) update.completed = completed;

    const result = await todosCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: 'after' }
    );

    if (!result.value) return res.status(404).json({ error: 'Todo not found' });
    res.json(result.value);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid id' });
  }
});

// DELETE /todos/:id: удалить задачу
app.delete('/todos/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await todosCollection.findOneAndDelete({
      _id: new ObjectId(id),
    });
    if (!result.value) return res.status(404).json({ error: 'Todo not found' });
    res.json(result.value);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid id' });
  }
});
