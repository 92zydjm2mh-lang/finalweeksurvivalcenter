
from flask import Flask, render_template, session, jsonify
import random

app = Flask(__name__)
app.secret_key = "final-week-secret-key"


@app.route("/")
def home():
    sanity = random.randint(0, 20)

    games = [
        {"name": "軟綿綿捏捏球", "description": "把壓力都捏掉。"},
        {"name": "泡泡紙", "description": "戳掉煩惱。"},
        {"name": "討厭的人消失計畫", "description": "我要逮捕你。"},
        {"name": "史萊姆", "description": "釋放壓力。"}
    ]

    return render_template(
        "index.html",
        sanity=sanity,
        games=games
    )

# ===== 泡泡紙遊戲 =====

TOTAL_BUBBLES = 36


@app.route("/api/bubble/pop", methods=["POST"])
def pop_bubble():
    popped = session.get("popped_bubbles", 0)

    if popped < TOTAL_BUBBLES:
        popped += 1

    session["popped_bubbles"] = popped

    return jsonify({
        "popped": popped,
        "remaining": TOTAL_BUBBLES - popped
    })


@app.route("/api/bubble/reset", methods=["POST"])
def reset_bubbles():
    session["popped_bubbles"] = 0

    return jsonify({
        "popped": 0,
        "remaining": TOTAL_BUBBLES
    })

@app.route("/api/bubble/status", methods=["GET"])
def bubble_status():
    popped = session.get("popped_bubbles", 0)

    return jsonify({
        "popped": popped,
        "remaining": TOTAL_BUBBLES - popped
    })


# ===== GAME 03: DISAPPEAR PLAN =====

@app.route("/api/person/summon", methods=["POST"])
def summon_person():
    from flask import request

    name = request.json.get("name", "").strip()

    if not name:
        return jsonify({"error": "請輸入名字"}), 400

    people = session.get("people", [])

    person_id = len(people) + 1

    person = {
        "id": person_id,
        "name": name,
        "status": "present"
    }

    people.append(person)
    session["people"] = people

    return jsonify(person)


@app.route("/api/person/disappear", methods=["POST"])
def disappear_person():
    from flask import request

    person_id = request.json.get("id")

    people = session.get("people", [])

    for person in people:
        if person["id"] == person_id:
            person["status"] = "disappeared"
            break

    session["people"] = people

    return jsonify({
        "success": True,
        "people": people
    })

# ===== GAME 04: SLIME LAB =====

@app.route("/api/slime/squish", methods=["POST"])
def slime_squish():
    count = session.get("slime_count", 0)
    count += 1

    session["slime_count"] = count

    return jsonify({
        "count": count,
        "message": "史萊姆揉捏+1！"
    })


@app.route("/api/slime/status", methods=["GET"])
def slime_status():
    count = session.get("slime_count", 0)

    return jsonify({
        "count": count
    })


if __name__ == "__main__":
    app.run(debug=True)
