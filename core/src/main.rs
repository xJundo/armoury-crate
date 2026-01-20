use rog_anime::Pixel;
// use asusd::config::Config; // Example if exposed

fn main() {
    println!("Hello from Core Daemon!");
    let p = Pixel { color: 0xffffff, alpha: 1.0 };
    println!("Created a pixel from rog-anime: {:?}", p);
}
