import express, { type Request, Response } from "express";
import { prisma } from "../lib/prisma.js";

const server = express();
server.use(express.json());
server.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT;
const base64 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function toBase64(num: number): string {
	let result = "";

	while (num > 0) {
		const remainder = num % 62;
		result = base64[remainder] + result;
		num = Math.floor(num / 62);
	}

	return result;
}

server.post(
	"/shorten",
	async (req: Request<{}, {}, { longUrl: string }>, res: Response) => {
		const longUrl: string = req.body.longUrl;

		if (!longUrl) return res.status(400).json({ message: "URL is required" });

		// check if a shortUrl for this longUrl already exists
		const existingData = await prisma.urls.findUnique({
			where: {
				longUrl,
			},
		});

		if (existingData) {
			return res.status(200).json({
				message: "URL has been shortened",
				shortURl: existingData.shortUrl,
				longURL: longUrl,
			});
		} else {
			// it doesn't have a shortUrl so I create one

			// STEP 1 get unique id
			const createdData = await prisma.urls.create({
				data: {
					longUrl: longUrl,
					shortUrl: "",
					key: "",
				},
			});

			// STEP 2 convert to base 62
			const hashValue: string = toBase64(createdData.id);

			// STEP 3 create the short url
			const shortUrl: string = `http://localhost:8080/${hashValue}`;

			// STEP 4 save to database
			await prisma.urls.update({
				where: {
					id: createdData.id,
				},
				data: {
					shortUrl: shortUrl,
					key: hashValue,
				},
			});

			return res.status(201).json({
				message: "URL has been shortened",
				shortUrl,
				longUrl,
				key: hashValue,
			});
		}
	},
);

server.get("/:hash", async (req: Request, res: Response) => {
	if (!req.params.hash) {
		throw new Error("No key found");
	}

	const savedData = await prisma.urls.findUnique({
		where: {
			key: req.params.hash as string,
		},
	});

	if (!savedData) return res.status(400).json({ message: "No such url" });
	res.redirect(savedData.longUrl);
	return;
});

if (!PORT) throw new Error("Port is undefined");

server.listen(PORT, () => console.log(`listening on port ${PORT}`));
