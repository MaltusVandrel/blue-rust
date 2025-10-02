#[derive(Debug)]
struct ListSpot<T> {
    value: T,
    next: Option<Box<ListSpot<T>>>,
}

#[derive(Debug)]
struct List<T> {
    size: i64,
    start: Option<Box<ListSpot<T>>>,
}
impl<T> List<T> {
    pub fn new() -> Self {
        List {
            size: 0,
            start: None,
        }
    }
    pub fn push(&mut self, value: T) {
        let spot = Box::new(ListSpot { value, next: None });
        let mut current_spot = &mut self.start;
        loop {
            match current_spot {
                None => {
                    *current_spot = Some(spot);
                    break;
                }
                Some(this_spot) => {
                    current_spot = &mut this_spot.next;
                }
            }
        }
        self.size += 1;
    }
}
fn main() {
    let mut list = List::new();
    list.push(1);
    list.push(2);
    list.push(3);

    // Print the entire list using the {:?} format specifier
    println!("The list is: {:?}", list);
}
/*

#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let scale = dbg!(5);
    let rect1 = Rectangle {
        width: dbg!(30 * scale),
        height: 50,
    };

    dbg!(&rect1);
}


use std::cmp::Ordering;
use std::io;

use rand::Rng;
    loop {

        let mut guess: String = String::new();
        io::stdin()
            .read_line(&mut guess)
            .expect("Failed to read line");

        let guess: u32 = match guess.trim().parse() {
            Ok(num) => num,
            Err(_) => continue
        };

        match guess.cmp(&secret_number)  {
            Ordering::Less => println!("Too small!"),
            Ordering::Greater => println!("Too big!"),
            Ordering::Equal => {
                println!("You win!");
                break;
            },
        }
    }
*/

/*


use iced::widget::{button, container, column, row, text, text_input};
use iced::{ Length, Task, Theme};
use rand::Rng;

fn main() -> iced::Result {
    // Build + run using the functional API in 0.13.
    // `run_with` lets us create a non-Default initial state.
    iced::application("Guess the Number", update, view)
        .theme(|_| Theme::Dark)
        .centered()
        .run_with(|| (Game::new(), Task::none()))
}

// ----- State -----
#[derive(Debug)]
struct Game {
    input: String,
    feedback: String,
    secret: u32,
    wins: u32,
    tries: u32,
    min_guess: Option<u32>,
    max_guess: Option<u32>,
}

impl Game {
    fn new() -> Self {
        Self {
            input: String::new(),
            feedback: "Guess a number between 1 and 100".into(),
            secret: rand::rng().random_range(1..=100),
            wins: 0,
            tries: 0,
            min_guess: None,
            max_guess: None,
        }
    }

    fn new_secret(&mut self) {
        self.secret = rand::rng().random_range(1..=100);
        self.input.clear();
        self.tries = 0;
        self.min_guess = None;
        self.max_guess = None;
    }
}

// ----- Messages -----
#[derive(Debug, Clone)]
enum Message {
    InputChanged(String),
    Guess,
    NewRound, // optional manual reset
}

// ----- Update -----
fn update(state: &mut Game, message: Message) {
    use std::cmp::Ordering;

    match message {
        Message::InputChanged(s) => state.input = s,
        Message::Guess => {
            let trimmed = state.input.trim();
            let Ok(n) = trimmed.parse::<u32>() else {
                state.feedback = "Please enter a valid number (e.g. 42).".into();
                return;
            };

            // Track round min/max guesses
            state.min_guess = Some(state.min_guess.map_or(n, |m| m.min(n)));
            state.max_guess = Some(state.max_guess.map_or(n, |m| m.max(n)));
            state.tries += 1;

            match n.cmp(&state.secret) {
                Ordering::Less => state.feedback = "Too low.".into(),
                Ordering::Greater => state.feedback = "Too high.".into(),
                Ordering::Equal => {
                    state.wins += 1;
                    state.feedback = format!("Correct! It was {n}! New number chosen.");
                    state.new_secret(); // start a fresh round
                }
            }
        }
        Message::NewRound => {
            state.feedback = "New round started. Guess a number between 1 and 100!".into();
            state.new_secret();
        }
    }
}

// ----- View -----
fn view(state: &Game) -> iced::Element<'_, Message> {
    let stats = row![
        text(format!("Wins: {}", state.wins)),
        text(format!("  Tries this round: {}", state.tries)),
        text(format!(
            "  Min guess: {}",
            state.min_guess.map_or("—".into(), |v| v.to_string())
        )),
        text(format!(
            "  Max guess: {}",
            state.max_guess.map_or("—".into(), |v| v.to_string())
        )),
    ]
    .spacing(12);

    let input_row = row![
        text_input("Enter your guess...", &state.input)
            .on_input(Message::InputChanged)
            .on_submit(Message::Guess),
        button("Guess").on_press(Message::Guess),
        button("New round").on_press(Message::NewRound),
    ]
    .spacing(8);

    container(
        column![
            text("Guess the Number").size(28),
            stats,
            text(&state.feedback),
            input_row,
        ]
        .spacing(12)
        .padding(16),
    )
    .width(Length::Fill)   // take all horizontal space
    .height(Length::Fill)  // take all vertical space
    .center_x(Length::Fill)
    .center_y(Length::Fill)
    .into()
}


*/
