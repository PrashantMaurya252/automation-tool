import crypto from "crypto"

export const getKey = () => {
    const key = process.env.ENCRYPTION_KEY

    const hexKeyRegex = /^[0-9a-fA-F]{64}$/;
    // const isValid = hexKeyRegex.test("a3f5c8...64_chars_total");

    if (!key || !hexKeyRegex.test(key)) {
        throw new Error("ENCRYPTION_KEY must be 64 hex characters")
    }

    return Buffer.from(key, "hex")
}

export const encrypt = (text) => {
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv)
    const encrypted = Buffer.concat([cipher.update(text, "utf-8"), cipher.final()])

    return [
        iv.toString("hex"),
        cipher.getAuthTag().toString("hex"),
        encrypted.toString("hex")
    ].join(":")
}

export const decrypt = (value) => {
    const [ iv, tag, data ] = value.split(":")
    if (!iv || !tag || !data) {
        throw new Error("Invalid encrypted value")
    }
    const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(iv, "hex"))
    decipher.setAuthTag(Buffer.from(tag, "hex"))
    return Buffer.concat([
        decipher.update(Buffer.from(data, "hex")),
        decipher.final()
    ]).toString("utf-8")
}