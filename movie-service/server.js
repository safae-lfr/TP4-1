// movie-service/server.js
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config();

const packageDef = protoLoader.loadSync(
  path.join(__dirname, "../proto/movie.proto"), // now looks in ../proto relative to server.js
  {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  },
);
const movieProto = grpc.loadPackageDefinition(packageDef).movie;

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: "movies_db",
});

// Créer un film
async function createMovie(call, callback) {
  const { title, userId } = call.request;
  try {
    const [result] = await db.query(
      "INSERT INTO movies (title, userId) VALUES (?, ?)",
      [title, userId],
    );
    callback(null, { id: result.insertId, title, userId });
  } catch (err) {
    callback({ code: grpc.status.INTERNAL, message: err.message });
  }
}

// Récupérer un film par ID
async function getMovie(call, callback) {
  const { id } = call.request;
  try {
    const [rows] = await db.query("SELECT * FROM movies WHERE id = ?", [id]);
    if (rows.length === 0) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "Movie not found",
      });
    }
    callback(null, rows[0]);
  } catch (err) {
    callback({ code: grpc.status.INTERNAL, message: err.message });
  }
}

const server = new grpc.Server();
server.addService(movieProto.MovieService.service, {
  CreateMovie: createMovie,
  GetMovie: getMovie,
});

server.bindAsync(
  "0.0.0.0:50052",
  grpc.ServerCredentials.createInsecure(),
  (err, port) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log(`Movie Service running on port ${port}`);
  },
);
