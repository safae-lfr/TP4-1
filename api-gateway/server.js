const express = require("express");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const path = require("path");

const app = express();
app.use(express.json());

// Load protos
const userPackageDef = protoLoader.loadSync(
  path.join(__dirname, "../proto/user.proto"),
  {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  },
);
const moviePackageDef = protoLoader.loadSync(
  path.join(__dirname, "../proto/movie.proto"),
  {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  },
);

const userProto = grpc.loadPackageDefinition(userPackageDef).user;
const movieProto = grpc.loadPackageDefinition(moviePackageDef).movie;

// gRPC clients
const userClient = new userProto.UserService(
  "localhost:50051",
  grpc.credentials.createInsecure(),
);
const movieClient = new movieProto.MovieService(
  "localhost:50052",
  grpc.credentials.createInsecure(),
);

// REST routes
app.get("/users/:id", (req, res) => {
  const id = parseInt(req.params.id);
  userClient.GetUser({ id }, (err, user) => {
    if (err) {
      const status = err.code === grpc.status.NOT_FOUND ? 404 : 500;
      return res.status(status).json({ error: err.message });
    }
    res.json(user);
  });
});

app.get("/movies/:id", (req, res) => {
  const id = parseInt(req.params.id);
  movieClient.GetMovie({ id }, (err, movie) => {
    if (err) {
      const status = err.code === grpc.status.NOT_FOUND ? 404 : 500;
      return res.status(status).json({ error: err.message });
    }
    res.json(movie);
  });
});

app.post("/movies", (req, res) => {
  const { title, userId } = req.body;
  movieClient.CreateMovie({ title, userId }, (err, movie) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json(movie);
  });
});

app.listen(3000, () =>
  console.log("API Gateway running on http://localhost:3000"),
);
