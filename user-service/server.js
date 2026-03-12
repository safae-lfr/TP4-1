// user-service/server.js
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config();

// Chargement du fichier proto
const packageDef = protoLoader.loadSync(
  path.join(__dirname, "../proto/user.proto"), // now looks in ../proto relative to server.js
  {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  },
);
const userProto = grpc.loadPackageDefinition(packageDef).user;

// Connexion MySQL
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: "users_db",
});

// Implémentation de la méthode GetUser
async function getUser(call, callback) {
  const { id } = call.request;
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [id]);
    if (rows.length === 0) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "User not found",
      });
    }
    callback(null, rows[0]);
  } catch (err) {
    callback({ code: grpc.status.INTERNAL, message: err.message });
  }
}

// Création et démarrage du serveur gRPC
const server = new grpc.Server();
server.addService(userProto.UserService.service, { GetUser: getUser });

server.bindAsync(
  "0.0.0.0:50051",
  grpc.ServerCredentials.createInsecure(),
  (err, port) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log(`User Service running on port ${port}`);
  },
);
